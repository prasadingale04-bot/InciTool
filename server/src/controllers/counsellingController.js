const crypto = require('crypto');
const CounsellingAppointment = require('../models/CounsellingAppointment');
const SessionRecord = require('../models/SessionRecord');
const CounsellorAvailability = require('../models/CounsellorAvailability');
const CounsellingMessage = require('../models/CounsellingMessage');
const User = require('../models/User');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const emailService = require('../services/emailService');

const CATEGORIES = [
  'workplace_stress', 'work_life_balance', 'interpersonal_conflict',
  'manager_concerns', 'bullying_harassment', 'career_concerns',
  'emotional_wellbeing', 'personal_concerns', 'other',
];
const MODES = ['in_person', 'video', 'audio', 'chat'];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const genId = (prefix) =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
};

const sameDay = (a, b) =>
  a && b && new Date(a).toDateString() === new Date(b).toDateString();

const isUnavailableDate = async (counsellorId, date) => {
  const avail = await CounsellorAvailability.findOne({ counsellorId }).lean();
  if (!avail) return false;
  const d = new Date(date);
  if (avail.unavailableDates?.some((u) => sameDay(u, d))) return true;
  if (!avail.workingDays?.includes(d.getDay())) return true;
  return false;
};

// Validate a proposed slot against counsellor availability + double-booking
const validateSlot = async (counsellorId, date, time, durationMinutes, excludeAppointmentId = null) => {
  const avail = await CounsellorAvailability.findOne({ counsellorId }).lean();
  const duration = durationMinutes || avail?.defaultDurationMinutes || 60;
  const day = new Date(date).getDay();

  if (avail) {
    if (avail.workingDays?.length && !avail.workingDays.includes(day)) {
      return { ok: false, message: 'Counsellor is not available on this day' };
    }
    if (avail.unavailableDates?.some((u) => sameDay(u, date))) {
      return { ok: false, message: 'Counsellor is unavailable on this date' };
    }
    if (avail.timeSlots?.length) {
      const t = toMinutes(time);
      const fits = avail.timeSlots.some((s) => t >= toMinutes(s.start) && t + duration <= toMinutes(s.end));
      if (!fits) return { ok: false, message: 'Time is outside the counsellor’s available slots' };
    }
  }

  // Double-booking check: overlap on same date for confirmed/rescheduled/accepted appointments
  const start = toMinutes(time);
  const end = start + duration;
  const conflicts = await CounsellingAppointment.find({
    counsellorId,
    scheduledDate: { $ne: null },
    status: { $in: ['accepted', 'rescheduled', 'confirmed'] },
    ...(excludeAppointmentId ? { _id: { $ne: excludeAppointmentId } } : {}),
  }).lean();

  for (const c of conflicts) {
    if (!sameDay(c.scheduledDate, date) || !c.scheduledTime) continue;
    const cs = toMinutes(c.scheduledTime);
    const ce = cs + (c.durationMinutes || 60);
    if (start < ce && end > cs) {
      return { ok: false, message: 'This slot conflicts with an existing appointment' };
    }
  }
  return { ok: true, duration };
};

const pushHistory = (appt, action, actorId, note = '') => {
  appt.history.push({ action, actorId: actorId || null, note, at: new Date() });
};

const audit = (user, action, resourceId, metadata = {}) =>
  AuditLog.create({
    actorId: user?._id || null,
    action,
    resourceType: 'counselling',
    resourceId,
    metadata,
    ipAddress: undefined,
  }).catch(() => {});

// Normalize populated doc / ObjectId / string to an id string
const idOf = (v) => {
  if (!v) return null;
  if (typeof v === 'object') {
    if (v._id) return v._id.toString();
    if (v.id) return v.id.toString();
    const s = v.toString();
    return /^[a-f0-9]{24}$/i.test(s) ? s : null;
  }
  return v.toString();
};

const serializeAppointment = (a, viewer) => {
  const isOwner = idOf(a.requesterId) === viewer?._id?.toString();
  const isAssigned = idOf(a.counsellorId) === viewer?._id?.toString();
  const isCoordinator = viewer?.role === 'coordinator';
  const canSeeDetails = isOwner || isAssigned || isCoordinator;

  return {
    _id: a._id,
    appointmentId: a.appointmentId,
    category: a.category,
    mode: a.mode,
    status: a.status,
    preferredDate: a.preferredDate,
    preferredTime: a.preferredTime,
    scheduledDate: a.scheduledDate,
    scheduledTime: a.scheduledTime,
    durationMinutes: a.durationMinutes,
    rejectReason: isOwner || isCoordinator ? a.rejectReason : undefined,
    followUpRequired: a.followUpRequired,
    nextAppointmentDate: a.nextAppointmentDate,
    createdAt: a.createdAt,
    updatedAt: a.updatedAt,
    history: canSeeDetails ? a.history : [],
    employee: canSeeDetails && a.requesterId
      ? { id: a.requesterId._id || a.requesterId, name: a.requesterId.name || null }
      : isOwner ? { id: viewer._id, name: viewer.name } : undefined,
    counsellor: canSeeDetails && a.counsellorId
      ? { id: a.counsellorId._id || a.counsellorId, name: a.counsellorId.name || null }
      : undefined,
    description: isOwner || isAssigned ? a.description : undefined,
    // coordinators get operational fields only — never description/messages/notes
    ...(isCoordinator && !isOwner && !isAssigned ? { description: undefined } : {}),
  };
};

const loadAppointment = async (id) => {
  if (!/^[a-f0-9]{24}$/i.test(String(id))) {
    return CounsellingAppointment.findOne({ appointmentId: id })
      .populate('requesterId', 'name email role')
      .populate('counsellorId', 'name email role')
      .populate('preferredCounsellorId', 'name');
  }
  return CounsellingAppointment.findById(id)
    .populate('requesterId', 'name email role')
    .populate('counsellorId', 'name email role')
    .populate('preferredCounsellorId', 'name');
};

const canEmployeeAccess = (appt, user) => idOf(appt.requesterId) === user._id.toString();

const canCounsellorAccess = (appt, user) =>
  idOf(appt.counsellorId) === user._id.toString(); // only the assigned counsellor

// ===========================================================================
// EMPLOYEE (reporter) endpoints
// ===========================================================================

const createRequest = async (req, res, next) => {
  try {
    const { category, description, preferredDate, preferredTime, mode, preferredCounsellorId, confidentialityAck } = req.body;

    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ success: false, message: 'Please select a counselling category', errorCode: 'INVALID_CATEGORY' });
    }
    if (!preferredDate || !TIME_RE.test(preferredTime || '')) {
      return res.status(400).json({ success: false, message: 'Preferred date and a valid time (HH:mm) are required', errorCode: 'MISSING_FIELDS' });
    }
    const prefDate = new Date(preferredDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (prefDate < today) {
      return res.status(400).json({ success: false, message: 'Preferred date cannot be in the past', errorCode: 'INVALID_DATE' });
    }
    if (!confidentialityAck) {
      return res.status(400).json({ success: false, message: 'Confidentiality acknowledgement is required', errorCode: 'ACK_REQUIRED' });
    }
    if (mode && !MODES.includes(mode)) {
      return res.status(400).json({ success: false, message: 'Invalid counselling mode', errorCode: 'INVALID_MODE' });
    }

    const appt = await CounsellingAppointment.create({
      appointmentId: genId('CNT'),
      requesterId: req.user._id,
      category,
      description: description || '',
      preferredDate: new Date(preferredDate),
      preferredTime,
      mode: mode || 'in_person',
      preferredCounsellorId: preferredCounsellorId || null,
      confidentialityAck: true,
      history: [{ action: 'request_submitted', actorId: req.user._id, at: new Date() }],
    });

    // Notify coordinators — they assign a counsellor to each request
    const coordinators = await User.find({ role: 'coordinator', isActive: true }).select('_id name email').lean();

    await Notification.insertMany(coordinators.map((c) => ({
      userId: c._id,
      type: 'system_event',
      title: 'New Counselling Request',
      message: `New confidential counselling request ${appt.appointmentId} (${category.replace(/_/g, ' ')}) needs a counsellor assigned`,
    })));

    emailService.notifyUsers(coordinators, 'counselling_request_received', {
      appointmentId: appt.appointmentId,
      category,
    }).catch((e) => console.error('[email] counselling request failed:', e.message));

    audit(req.user, 'counselling_request_created', appt._id, { appointmentId: appt.appointmentId });
    res.status(201).json({ success: true, data: { appointment: serializeAppointment(appt, req.user) } });
  } catch (error) {
    next(error);
  }
};

const getMyAppointments = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = { requesterId: req.user._id };
    if (status) query.status = status;
    const appointments = await CounsellingAppointment.find(query)
      .populate('counsellorId', 'name')
      .sort({ updatedAt: -1 })
      .lean();
    res.json({ success: true, data: { appointments: appointments.map((a) => serializeAppointment(a, req.user)) } });
  } catch (error) {
    next(error);
  }
};

const getAppointment = async (req, res, next) => {
  try {
    const appt = await loadAppointment(req.params.id);
    if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });

    const user = req.user;
    const allowed =
      canEmployeeAccess(appt, user) ||
      canCounsellorAccess(appt, user) ||
      user.role === 'coordinator';
    if (!allowed) {
      return res.status(403).json({ success: false, message: 'Access denied', errorCode: 'ACCESS_DENIED' });
    }

    // Coordinator access is operational only — strip sensitive fields
    const serialized = serializeAppointment(appt, user);
    if (user.role === 'coordinator' && !canEmployeeAccess(appt, user) && idOf(appt.counsellorId) !== user._id.toString()) {
      delete serialized.description;
      serialized.history = [];
    }

    if (user.role !== 'coordinator' || canEmployeeAccess(appt, user)) {
      audit(user, 'counselling_record_viewed', appt._id, { appointmentId: appt.appointmentId });
    }

    res.json({ success: true, data: { appointment: serialized } });
  } catch (error) {
    next(error);
  }
};

const cancelAppointment = async (req, res, next) => {
  try {
    const appt = await loadAppointment(req.params.id);
    if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });
    if (!canEmployeeAccess(appt, req.user) && idOf(appt.counsellorId) !== req.user._id.toString() && req.user.role !== 'coordinator') {
      return res.status(403).json({ success: false, message: 'Access denied', errorCode: 'ACCESS_DENIED' });
    }
    if (['completed', 'cancelled'].includes(appt.status)) {
      return res.status(400).json({ success: false, message: `Cannot cancel a ${appt.status} appointment` });
    }

    const byEmployee = canEmployeeAccess(appt, req.user);
    appt.status = 'cancelled';
    pushHistory(appt, byEmployee ? 'cancelled_by_employee' : 'cancelled_by_counsellor', req.user._id, req.body?.reason || '');
    await appt.save();

    const recipient = byEmployee ? appt.counsellorId : appt.requesterId;
    if (recipient?._id || recipient) {
      const userDoc = await User.findById(recipient._id || recipient).lean();
      if (userDoc) {
        await Notification.create({
          userId: userDoc._id,
          type: 'system_event',
          title: 'Appointment Cancelled',
          message: `Counselling appointment ${appt.appointmentId} was cancelled`,
        });
        emailService.notifyUser(userDoc, 'counselling_appointment_cancelled', {
          name: userDoc.name,
          appointmentId: appt.appointmentId,
        }).catch(() => {});
      }
    }
    audit(req.user, 'counselling_appointment_cancelled', appt._id);
    res.json({ success: true, data: { appointment: serializeAppointment(appt, req.user) } });
  } catch (error) {
    next(error);
  }
};

const requestFollowUp = async (req, res, next) => {
  try {
    const appt = await loadAppointment(req.params.id);
    if (!appt || !canEmployeeAccess(appt, req.user)) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }
    appt.followUpRequired = true;
    if (req.body?.preferredDate) appt.nextAppointmentDate = new Date(req.body.preferredDate);
    pushHistory(appt, 'follow_up_requested', req.user._id);
    await appt.save();

    if (appt.counsellorId) {
      const counsellor = await User.findById(appt.counsellorId._id || appt.counsellorId).lean();
      if (counsellor) {
        await Notification.create({
          userId: counsellor._id,
          type: 'system_event',
          title: 'Follow-up Requested',
          message: `Employee requested a follow-up for appointment ${appt.appointmentId}`,
        });
        emailService.notifyUser(counsellor, 'counselling_followup_reminder', {
          name: counsellor.name,
          appointmentId: appt.appointmentId,
        }).catch(() => {});
      }
    }
    res.json({ success: true, data: { appointment: serializeAppointment(appt, req.user) } });
  } catch (error) {
    next(error);
  }
};

// ===========================================================================
// COUNSELLOR endpoints
// ===========================================================================

const getCounsellorAppointments = async (req, res, next) => {
  try {
    const { status, scope } = req.query;
    const query = {};
    // Counsellors only see requests assigned to them — coordinators assign first
    if (scope === 'all') query.$or = [{ counsellorId: req.user._id }, { counsellorId: null, status: 'pending' }];
    else query.counsellorId = req.user._id;
    if (status) query.status = status;

    const appointments = await CounsellingAppointment.find(query)
      .populate('requesterId', 'name email')
      .populate('counsellorId', 'name')
      .sort({ scheduledDate: 1, updatedAt: -1 })
      .limit(200)
      .lean();

    res.json({ success: true, data: { appointments: appointments.map((a) => serializeAppointment(a, req.user)) } });
  } catch (error) {
    next(error);
  }
};

const updateAppointmentStatus = async (req, res, next) => {
  try {
    const { action } = req.params; // accept | reject | confirm | reschedule | assign | complete
    const appt = await CounsellingAppointment.findById(req.params.id)
      .populate('requesterId', 'name email emailPreferences')
      .populate('counsellorId', 'name email');
    if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });

    if (req.user.role === 'counsellor' &&
        idOf(appt.counsellorId) !== req.user._id.toString() &&
        !(action === 'accept' && !appt.counsellorId)) {
      return res.status(403).json({ success: false, message: 'You can only manage appointments assigned to you', errorCode: 'ACCESS_DENIED' });
    }

    const employee = appt.requesterId;
    const notify = async (type, vars = {}) => {
      if (!employee?.email) return;
      emailService.notifyUser(employee, type, { name: employee.name, appointmentId: appt.appointmentId, ...vars }).catch(() => {});
      await Notification.create({
        userId: employee._id,
        type: 'system_event',
        title: vars.title || 'Appointment Update',
        message: vars.message || `Appointment ${appt.appointmentId} update`,
      });
    };

    switch (action) {
      case 'accept': {
        if (appt.status !== 'pending') return res.status(400).json({ success: false, message: 'Only pending requests can be accepted' });
        appt.counsellorId = req.user._id;
        appt.status = 'accepted';
        pushHistory(appt, 'accepted', req.user._id);
        await appt.save();
        await notify('counselling_appointment_confirmed', {
          title: 'Counselling Request Accepted',
          message: `Your counselling request ${appt.appointmentId} was accepted. Awaiting date confirmation.`,
        });
        break;
      }
      case 'reject': {
        if (appt.status !== 'pending' && appt.status !== 'accepted') {
          return res.status(400).json({ success: false, message: 'Cannot reject at this stage' });
        }
        appt.status = 'rejected';
        appt.rejectReason = req.body?.reason || 'No reason provided';
        pushHistory(appt, 'rejected', req.user._id, appt.rejectReason);
        await appt.save();
        await notify('counselling_request_rejected', {
          title: 'Counselling Request Declined',
          message: `Your counselling request ${appt.appointmentId} was declined.`,
        });
        break;
      }
      case 'confirm': {
        if (!['accepted', 'rescheduled'].includes(appt.status)) {
          return res.status(400).json({ success: false, message: 'Appointment must be accepted first' });
        }
        const { date, time } = req.body || {};
        if (!date || !TIME_RE.test(time || '')) {
          return res.status(400).json({ success: false, message: 'date and time (HH:mm) are required' });
        }
        const check = await validateSlot(idOf(appt.counsellorId) || req.user._id, date, time, appt.durationMinutes, appt._id);
        if (!check.ok) return res.status(409).json({ success: false, message: check.message, errorCode: 'SLOT_UNAVAILABLE' });
        appt.scheduledDate = new Date(date);
        appt.scheduledTime = time;
        appt.durationMinutes = check.duration;
        appt.status = 'confirmed';
        pushHistory(appt, 'confirmed', req.user._id, `${date} ${time}`);
        await appt.save();
        await notify('counselling_appointment_confirmed', {
          title: 'Appointment Confirmed',
          message: `Your counselling appointment ${appt.appointmentId} is confirmed.`,
        });
        break;
      }
      case 'reschedule': {
        if (!['accepted', 'rescheduled', 'confirmed'].includes(appt.status)) {
          return res.status(400).json({ success: false, message: 'Cannot reschedule at this stage' });
        }
        const { date, time, note } = req.body || {};
        if (!date || !TIME_RE.test(time || '')) {
          return res.status(400).json({ success: false, message: 'date and time (HH:mm) are required' });
        }
        const counsellorId = idOf(appt.counsellorId) || req.user._id;
        const check = await validateSlot(counsellorId, date, time, appt.durationMinutes, appt._id);
        if (!check.ok) return res.status(409).json({ success: false, message: check.message, errorCode: 'SLOT_UNAVAILABLE' });
        appt.scheduledDate = new Date(date);
        appt.scheduledTime = time;
        appt.status = 'rescheduled';
        pushHistory(appt, 'rescheduled', req.user._id, note || `${date} ${time}`);
        await appt.save();
        await notify('counselling_appointment_rescheduled', {
          title: 'Appointment Rescheduled',
          message: `Your counselling appointment ${appt.appointmentId} was rescheduled.`,
        });
        break;
      }
      case 'assign': {
        if (req.user.role !== 'coordinator' && req.user.role !== 'counsellor') {
          return res.status(403).json({ success: false, message: 'Access denied', errorCode: 'ACCESS_DENIED' });
        }
        const { counsellorId } = req.body || {};
        const target = await User.findOne({ _id: counsellorId, role: 'counsellor', isActive: true });
        if (!target) return res.status(400).json({ success: false, message: 'Invalid counsellor' });
        const prev = appt.counsellorId;
        appt.counsellorId = target._id;
        pushHistory(appt, 'reassigned', req.user._id, `From ${prev?.name || 'unassigned'} to ${target.name}`);
        await appt.save();
        await Notification.create({
          userId: target._id,
          type: 'system_event',
          title: 'Counselling Appointment Assigned',
          message: `Appointment ${appt.appointmentId} assigned to you`,
        });
        emailService.notifyUser(target, 'counselling_appointment_assigned', {
          name: target.name,
          appointmentId: appt.appointmentId,
        }).catch(() => {});
        break;
      }
      case 'complete': {
        if (appt.status !== 'confirmed' && appt.status !== 'rescheduled') {
          return res.status(400).json({ success: false, message: 'Only confirmed appointments can be completed' });
        }
        appt.status = 'completed';
        pushHistory(appt, 'completed', req.user._id);
        await appt.save();
        // Auto-create a draft session record so it appears in session history
        const existing = await SessionRecord.findOne({ appointmentId: appt._id }).lean();
        if (!existing) {
          await SessionRecord.create({
            sessionId: genId('SES'),
            appointmentId: appt._id,
            employeeId: appt.requesterId._id || appt.requesterId,
            counsellorId: appt.counsellorId?._id || appt.counsellorId || req.user._id,
            sessionDate: appt.scheduledDate || new Date(),
            durationMinutes: appt.durationMinutes || 60,
            category: appt.category,
            status: 'draft',
            createdBy: req.user._id,
          });
        }
        break;
      }
      default:
        return res.status(400).json({ success: false, message: 'Unknown action' });
    }

    audit(req.user, `counselling_${action}`, appt._id, { appointmentId: appt.appointmentId });
    const fresh = await loadAppointment(appt._id);
    res.json({ success: true, data: { appointment: serializeAppointment(fresh, req.user) } });
  } catch (error) {
    next(error);
  }
};

// ---- Counsellor availability ----

const getAvailability = async (req, res, next) => {
  try {
    const counsellorId = req.user.role === 'coordinator' && req.query.counsellorId
      ? req.query.counsellorId
      : req.user._id;
    let avail = await CounsellorAvailability.findOne({ counsellorId }).lean();
    if (!avail) {
      avail = { counsellorId, workingDays: [1, 2, 3, 4, 5], timeSlots: [], unavailableDates: [], defaultDurationMinutes: 60 };
    }
    res.json({ success: true, data: { availability: avail } });
  } catch (error) {
    next(error);
  }
};

const updateAvailability = async (req, res, next) => {
  try {
    const { workingDays, timeSlots, unavailableDates, defaultDurationMinutes } = req.body || {};
    if (workingDays && (!Array.isArray(workingDays) || workingDays.some((d) => d < 0 || d > 6))) {
      return res.status(400).json({ success: false, message: 'workingDays must be an array of 0-6' });
    }
    if (timeSlots && !Array.isArray(timeSlots)) {
      return res.status(400).json({ success: false, message: 'timeSlots must be an array' });
    }
    const avail = await CounsellorAvailability.findOneAndUpdate(
      { counsellorId: req.user._id },
      {
        $set: {
          ...(workingDays !== undefined ? { workingDays } : {}),
          ...(timeSlots !== undefined ? { timeSlots } : {}),
          ...(unavailableDates !== undefined ? { unavailableDates: unavailableDates.map((d) => new Date(d)) } : {}),
          ...(defaultDurationMinutes !== undefined ? { defaultDurationMinutes } : {}),
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );
    res.json({ success: true, data: { availability: avail } });
  } catch (error) {
    next(error);
  }
};

// ---- Session records ----

const listSessions = async (req, res, next) => {
  try {
    const query = {};
    if (req.user.role === 'counsellor') query.counsellorId = req.user._id;
    else if (req.user.role === 'coordinator') {
      // Coordinators NEVER see session record content — count only
      const total = await SessionRecord.countDocuments();
      const byStatus = await SessionRecord.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
      return res.json({ success: true, data: { sessions: [], stats: { total, byStatus } } });
    } else {
      query.employeeId = req.user._id;
    }
    const sessions = await SessionRecord.find(query)
      .populate('employeeId', 'name')
      .populate('counsellorId', 'name')
      .sort({ sessionDate: -1 })
      .limit(100)
      .lean()
      .then((docs) => docs.map(SessionRecord.decryptDoc));
    // Private notes are counsellor-only — strip for everyone else
    const isCounsellor = req.user.role === 'counsellor';
    const safe = isCounsellor ? sessions : sessions.map((s) => { const { privateNotes, ...rest } = s; return rest; });
    res.json({ success: true, data: { sessions: safe } });
  } catch (error) {
    next(error);
  }
};

const createSession = async (req, res, next) => {
  try {
    const appt = await CounsellingAppointment.findById(req.params.appointmentId)
      .populate('requesterId', 'name')
      .populate('counsellorId', 'name');
    if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });
    if (req.user.role === 'counsellor' && idOf(appt.counsellorId) !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied', errorCode: 'ACCESS_DENIED' });
    }
    if (!['completed', 'confirmed', 'rescheduled'].includes(appt.status)) {
      return res.status(400).json({ success: false, message: 'Session records can only be created for confirmed/completed appointments' });
    }

    const existing = await SessionRecord.findOne({ appointmentId: appt._id }).lean();
    if (existing) {
      return res.status(409).json({ success: false, message: 'A session record already exists for this appointment' });
    }

    const {
      sessionDate, durationMinutes, discussionSummary, supportProvided,
      suggestedActions, followUpRequired, nextAppointmentDate, privateNotes, status,
    } = req.body || {};

    const record = await SessionRecord.create({
      sessionId: genId('SES'),
      appointmentId: appt._id,
      employeeId: idOf(appt.requesterId),
      counsellorId: idOf(appt.counsellorId) || req.user._id,
      sessionDate: sessionDate ? new Date(sessionDate) : appt.scheduledDate || new Date(),
      durationMinutes: durationMinutes || appt.durationMinutes || 60,
      category: appt.category,
      discussionSummary: discussionSummary || '',
      supportProvided: supportProvided || '',
      suggestedActions: suggestedActions || '',
      followUpRequired: !!followUpRequired,
      nextAppointmentDate: nextAppointmentDate ? new Date(nextAppointmentDate) : null,
      privateNotes: privateNotes || '',
      status: status === 'finalized' ? 'finalized' : 'draft',
      createdBy: req.user._id,
    });

    if (followUpRequired) {
      appt.followUpRequired = true;
      if (nextAppointmentDate) appt.nextAppointmentDate = new Date(nextAppointmentDate);
      pushHistory(appt, 'follow_up_flagged', req.user._id);
      await appt.save();
    }

    audit(req.user, 'counselling_session_created', record._id, { sessionId: record.sessionId });
    res.status(201).json({ success: true, data: { session: SessionRecord.decryptDoc(record) } });
  } catch (error) {
    next(error);
  }
};

const getSession = async (req, res, next) => {
  try {
    const record = await SessionRecord.findById(req.params.id)
      .populate('employeeId', 'name')
      .populate('counsellorId', 'name');
    if (!record) return res.status(404).json({ success: false, message: 'Session record not found' });

    const user = req.user;
    const isOwner = idOf(record.employeeId) === user._id.toString() || record.employeeId?.toString() === user._id.toString();
    const isCounsellor = idOf(record.counsellorId) === user._id.toString();

    // Employees can see their own session records but NOT counsellor private notes
    if (isOwner) {
      audit(user, 'counselling_session_viewed', record._id, { sessionId: record.sessionId });
      const doc = SessionRecord.decryptDoc(record);
      delete doc.privateNotes; // stricter permission — private notes are counsellor-only
      return res.json({ success: true, data: { session: doc } });
    }
    if (isCounsellor || user.role === 'coordinator') {
      if (user.role === 'coordinator') {
        return res.status(403).json({ success: false, message: 'Counselling Administrators cannot access session record content', errorCode: 'ACCESS_DENIED' });
      }
      audit(user, 'counselling_session_viewed', record._id, { sessionId: record.sessionId });
      return res.json({ success: true, data: { session: SessionRecord.decryptDoc(record) } });
    }
    return res.status(403).json({ success: false, message: 'Access denied', errorCode: 'ACCESS_DENIED' });
  } catch (error) {
    next(error);
  }
};

const updateSession = async (req, res, next) => {
  try {
    const record = await SessionRecord.findById(req.params.id);
    if (!record) return res.status(404).json({ success: false, message: 'Session record not found' });
    const isCounsellor = record.counsellorId?.toString() === req.user._id.toString();
    if (!isCounsellor) {
      return res.status(403).json({ success: false, message: 'Only the assigned counsellor can edit session records', errorCode: 'ACCESS_DENIED' });
    }
    if (record.status === 'finalized') {
      return res.status(409).json({ success: false, message: 'Finalized session records are read-only' });
    }

    const allowed = ['sessionDate', 'durationMinutes', 'discussionSummary', 'supportProvided', 'suggestedActions', 'followUpRequired', 'nextAppointmentDate', 'privateNotes', 'status'];
    for (const key of allowed) {
      if (req.body[key] !== undefined) record[key] = req.body[key];
    }
    if (req.body.status === 'finalized') record.status = 'finalized';
    record.markModified('discussionSummary');
    record.markModified('supportProvided');
    record.markModified('suggestedActions');
    record.markModified('privateNotes');
    await record.save();
    audit(req.user, 'counselling_session_updated', record._id, { sessionId: record.sessionId });
    res.json({ success: true, data: { session: SessionRecord.decryptDoc(record) } });
  } catch (error) {
    next(error);
  }
};

// ===========================================================================
// Private messaging
// ===========================================================================

const getMessages = async (req, res, next) => {
  try {
    const appt = await loadAppointment(req.params.appointmentId);
    if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });
    const user = req.user;
    const isParty =
      idOf(appt.requesterId) === user._id.toString() ||
      idOf(appt.counsellorId) === user._id.toString() ||
      (!appt.counsellorId && user.role === 'counsellor'); // pending: any counsellor may reply? restrict below
    if (!isParty && user.role !== 'coordinator') {
      return res.status(403).json({ success: false, message: 'Access denied', errorCode: 'ACCESS_DENIED' });
    }
    // Coordinators cannot read private messages
    if (user.role === 'coordinator') {
      return res.status(403).json({ success: false, message: 'Counselling Administrators cannot access private counselling messages', errorCode: 'ACCESS_DENIED' });
    }

    const messages = await CounsellingMessage.find({ appointmentId: appt._id, isDeleted: false })
      .populate('senderId', 'name role')
      .sort({ createdAt: 1 })
      .lean();

    // Mark incoming as read
    await CounsellingMessage.updateMany(
      { appointmentId: appt._id, receiverId: user._id, readAt: null },
      { readAt: new Date() }
    );

    res.json({
      success: true,
      data: {
        messages: messages.map((m) => ({
          id: m._id,
          content: m.content,
          senderName: m.senderId?.name || 'Unknown',
          senderId: m.senderId?._id || m.senderId,
          isMine: (m.senderId?._id || m.senderId)?.toString() === user._id.toString(),
          read: !!m.readAt,
          at: m.createdAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

const sendMessage = async (req, res, next) => {
  try {
    const { content, attachment } = req.body || {};
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Message content is required' });
    }
    const appt = await CounsellingAppointment.findById(req.params.appointmentId)
      .populate('requesterId', 'name email emailPreferences')
      .populate('counsellorId', 'name email emailPreferences');
    if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });

    const user = req.user;
    const isEmployee = idOf(appt.requesterId) === user._id.toString();
    const isCounsellor = idOf(appt.counsellorId) === user._id.toString();
    if (!isEmployee && !isCounsellor) {
      return res.status(403).json({ success: false, message: 'Access denied', errorCode: 'ACCESS_DENIED' });
    }

    const receiverId = isEmployee ? idOf(appt.counsellorId) : idOf(appt.requesterId);
    if (!receiverId) {
      return res.status(400).json({ success: false, message: 'No recipient assigned yet — wait for a counsellor to accept' });
    }

    const message = await CounsellingMessage.create({
      appointmentId: appt._id,
      senderId: user._id,
      receiverId,
      content: content.trim(),
      attachment: attachment || null,
    });

    const receiver = await User.findById(receiverId).lean();
    if (receiver) {
      const unread = await CounsellingMessage.countDocuments({ appointmentId: appt._id, receiverId: receiver._id, readAt: null });
      await Notification.create({
        userId: receiver._id,
        type: 'new_message',
        title: 'New Counselling Message',
        message: `You have a new private message regarding appointment ${appt.appointmentId}`,
      });
      emailService.notifyUser(receiver, 'counselling_new_message', {
        name: receiver.name,
        appointmentId: appt.appointmentId,
      }).catch(() => {});
      if (global.io) global.io.to(`counselling-${appt._id}`).emit('new-message', { message, unread });
    }

    audit(user, 'counselling_message_sent', message._id, { appointmentId: appt.appointmentId });
    res.status(201).json({
      success: true,
      data: {
        message: {
          id: message._id,
          content: message.content,
          senderName: user.name,
          senderId: user._id,
          isMine: true,
          read: false,
          at: message.createdAt,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ===========================================================================
// Coordinator analytics — aggregated only, no sensitive content
// ===========================================================================

const getAnalytics = async (req, res, next) => {
  try {
    const [total, byStatus, monthly, workload, completion] = await Promise.all([
      CounsellingAppointment.countDocuments(),
      CounsellingAppointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      CounsellingAppointment.aggregate([
        { $group: { _id: { y: { $year: '$createdAt' }, m: { $month: '$createdAt' } }, count: { $sum: 1 } } },
        { $sort: { '_id.y': 1, '_id.m': 1 } },
      ]),
      CounsellingAppointment.aggregate([
        { $match: { counsellorId: { $ne: null } } },
        { $group: { _id: '$counsellorId', total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } } } },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'u' } },
        { $unwind: '$u' },
        { $project: { id: '$_id', name: '$u.name', total: 1, completed: 1 } },
        { $sort: { total: -1 } },
      ]),
      CounsellingAppointment.aggregate([
        { $group: { _id: null, total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } }, cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } } } },
      ]),
    ]);

    const sessionsTotal = await SessionRecord.countDocuments();
    const followUps = await CounsellingAppointment.countDocuments({ followUpRequired: true });

    res.json({
      success: true,
      data: {
        summary: {
          totalRequests: total,
          pending: byStatus.find((s) => s._id === 'pending')?.count || 0,
          completedSessions: sessionsTotal,
          cancelled: byStatus.find((s) => s._id === 'cancelled')?.count || 0,
          followUpsRequired: followUps,
        },
        byStatus: byStatus.map((s) => ({ status: s._id, count: s.count })),
        monthlyTrend: monthly.map((x) => ({ month: `${x._id.y}-${String(x._id.m).padStart(2, '0')}`, requests: x.count })),
        counsellorWorkload: workload,
        completion: completion[0] || { total: 0, completed: 0, cancelled: 0 },
      },
    });
  } catch (error) {
    next(error);
  }
};

const getCoordinatorAppointments = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status) query.status = status;
    const appointments = await CounsellingAppointment.find(query)
      .populate('requesterId', 'name')
      .populate('counsellorId', 'name')
      .populate('preferredCounsellorId', 'name')
      .sort({ scheduledDate: 1, updatedAt: -1 })
      .limit(200)
      .lean();
    // Operational view only — no description, no history notes, no messages
    res.json({
      success: true,
      data: {
        appointments: appointments.map((a) => ({
          _id: a._id,
          appointmentId: a.appointmentId,
          category: a.category,
          mode: a.mode,
          status: a.status,
          preferredDate: a.preferredDate,
          preferredTime: a.preferredTime,
          scheduledDate: a.scheduledDate,
          scheduledTime: a.scheduledTime,
          employee: { name: a.requesterId?.name || 'Unknown' },
          counsellor: a.counsellorId ? { name: a.counsellorId.name } : null,
          preferredCounsellor: a.preferredCounsellorId
            ? { id: a.preferredCounsellorId._id || a.preferredCounsellorId, name: a.preferredCounsellorId.name }
            : null,
          followUpRequired: a.followUpRequired,
          createdAt: a.createdAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

// List counsellors (for assignment dropdowns / preferred counsellor)
const getCounsellors = async (req, res, next) => {
  try {
    const counsellors = await User.find({ role: 'counsellor', isActive: true })
      .select('name email')
      .sort({ name: 1 })
      .lean();
    res.json({ success: true, data: { counsellors } });
  } catch (error) {
    next(error);
  }
};

// ===========================================================================
// Counselling Team profiles ("Our Counselling Team" page)
// ===========================================================================

const serializeTeamMember = (u) => ({
  id: u._id,
  name: u.name,
  role: u.role, // 'coordinator' | 'counsellor'
  department: u.profile?.department || '',
  qualifications: u.profile?.qualifications || '',
  experience: u.profile?.experience || '',
  expertise: u.profile?.expertise || [],
  languages: u.profile?.languages || [],
  bio: u.profile?.bio || '',
  contactEmail: u.profile?.contactEmail || '',
  photo: u.profile?.photo || '',
  approved: !!u.profile?.approved,
});

const toList = (v) =>
  Array.isArray(v) ? v.map((s) => String(s).trim()).filter(Boolean).slice(0, 20)
    : String(v || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 20);

const pickProfileFields = (body, includeApproval = false) => {
  const set = {};
  for (const k of ['department', 'qualifications', 'experience', 'bio', 'contactEmail']) {
    if (body[k] !== undefined) set[`profile.${k}`] = String(body[k] || '').slice(0, 2000);
  }
  if (body.expertise !== undefined) set['profile.expertise'] = toList(body.expertise);
  if (body.languages !== undefined) set['profile.languages'] = toList(body.languages);
  if (includeApproval && body.approved !== undefined) set['profile.approved'] = !!body.approved;
  return set;
};

// Public directory — approved, active team members only
const listTeam = async (req, res, next) => {
  try {
    const members = await User.find({
      role: { $in: ['coordinator', 'counsellor'] },
      isActive: true,
      'profile.approved': true,
    })
      .select('name role profile')
      .sort({ name: 1 })
      .lean();

    const administrator = members.filter((m) => m.role === 'coordinator').map(serializeTeamMember);
    const counsellors = members.filter((m) => m.role === 'counsellor').map(serializeTeamMember);
    res.json({ success: true, data: { administrator, counsellors } });
  } catch (error) {
    next(error);
  }
};

// Own profile (counsellor/coordinator) — includes approval state for editing
const getMyTeamProfile = async (req, res, next) => {
  try {
    if (!['counsellor', 'coordinator'].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Access denied', errorCode: 'ACCESS_DENIED' });
    }
    res.json({ success: true, data: { member: serializeTeamMember(req.user) } });
  } catch (error) {
    next(error);
  }
};

// Coordinator-only: all team members incl. unapproved, for management
const listTeamForManagement = async (req, res, next) => {
  try {
    const members = await User.find({ role: { $in: ['coordinator', 'counsellor'] }, isActive: true })
      .select('name email role profile')
      .sort({ role: 1, name: 1 })
      .lean();
    res.json({ success: true, data: { members: members.map(serializeTeamMember) } });
  } catch (error) {
    next(error);
  }
};

const updateMyTeamProfile = async (req, res, next) => {
  try {
    if (req.user.role !== 'coordinator') {
      return res.status(403).json({ success: false, message: 'Only the Counselling Administrator can edit team profiles', errorCode: 'ACCESS_DENIED' });
    }
    const set = pickProfileFields(req.body || {});
    if (Object.keys(set).length) {
      await User.updateOne({ _id: req.user._id }, { $set: set });
      audit(req.user, 'counselling_profile_updated', req.user._id, { self: true });
    }
    const fresh = await User.findById(req.user._id).select('name role profile').lean();
    res.json({ success: true, data: { member: serializeTeamMember(fresh) } });
  } catch (error) {
    next(error);
  }
};

// Coordinator manages any team member's profile, including approval
const updateTeamProfile = async (req, res, next) => {
  try {
    const target = await User.findOne({
      _id: req.params.userId,
      role: { $in: ['coordinator', 'counsellor'] },
      isActive: true,
    });
    if (!target) return res.status(404).json({ success: false, message: 'Team member not found' });

    const set = pickProfileFields(req.body || {}, true);
    if (Object.keys(set).length) {
      await User.updateOne({ _id: target._id }, { $set: set });
      audit(req.user, 'counselling_profile_updated', target._id, { by: 'coordinator' });
    }
    const fresh = await User.findById(target._id).select('name role profile').lean();
    res.json({ success: true, data: { member: serializeTeamMember(fresh) } });
  } catch (error) {
    next(error);
  }
};

// Coordinator creates a brand-new counsellor/administrator account + profile
const createTeamMember = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required', errorCode: 'MISSING_FIELDS' });
    }
    if (String(password).length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters', errorCode: 'PASSWORD_TOO_SHORT' });
    }
    const memberRole = ['counsellor', 'coordinator'].includes(role) ? role : 'counsellor';

    const exists = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (exists) {
      return res.status(409).json({ success: false, message: 'A user with this email already exists', errorCode: 'EMAIL_EXISTS' });
    }

    const set = pickProfileFields(req.body || {}, true);
    const user = await User.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      passwordHash: password,
      role: memberRole,
      isEmailVerified: true, // admin-provisioned accounts can sign in immediately
      profile: {},
    });
    if (Object.keys(set).length) {
      await User.updateOne({ _id: user._id }, { $set: set });
    }
    audit(req.user, 'counselling_member_created', user._id, { role: memberRole });

    const fresh = await User.findById(user._id).select('name role profile').lean();
    res.status(201).json({ success: true, data: { member: serializeTeamMember(fresh) } });
  } catch (error) {
    next(error);
  }
};

const path = require('path');
const fs = require('fs');
const PROFILES_DIR = path.join(__dirname, '../../uploads/profiles');

const uploadTeamPhoto = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No photo uploaded', errorCode: 'NO_FILE' });
    }
    const targetId = req.params.userId || req.user._id;
    const isSelf = targetId.toString() === req.user._id.toString();
    if (!isSelf && req.user.role !== 'coordinator') {
      return res.status(403).json({ success: false, message: 'Only the Counselling Administrator can update profile photos', errorCode: 'ACCESS_DENIED' });
    }
    // Non-coordinators may not change any profile photo at all
    if (req.user.role !== 'coordinator') {
      return res.status(403).json({ success: false, message: 'Only the Counselling Administrator can update profile photos', errorCode: 'ACCESS_DENIED' });
    }
    const target = await User.findOne({
      _id: targetId,
      role: { $in: ['coordinator', 'counsellor'] },
      isActive: true,
    });
    if (!target) return res.status(404).json({ success: false, message: 'Team member not found' });

    // Remove previous photo file if any
    const old = target.profile?.photo;
    if (old) {
      const oldPath = path.join(PROFILES_DIR, path.basename(old));
      fs.promises.unlink(oldPath).catch(() => {});
    }

    await User.updateOne({ _id: target._id }, { $set: { 'profile.photo': req.file.filename } });
    audit(req.user, 'counselling_photo_updated', target._id, {});
    res.json({ success: true, data: { photo: req.file.filename } });
  } catch (error) {
    next(error);
  }
};

// Permanently delete a team member — counsellors only, never administrators
const deleteTeamProfile = async (req, res, next) => {
  try {
    const target = await User.findOne({
      _id: req.params.userId,
      role: { $in: ['coordinator', 'counsellor'] },
      isActive: true,
    });
    if (!target) return res.status(404).json({ success: false, message: 'Team member not found' });
    if (target.role === 'coordinator') {
      return res.status(403).json({ success: false, message: 'The Counselling Administrator profile cannot be deleted', errorCode: 'ACCESS_DENIED' });
    }

    // Remove stored photo file
    const photo = target.profile?.photo;
    if (photo) {
      const p = path.join(PROFILES_DIR, path.basename(photo));
      fs.promises.unlink(p).catch(() => {});
    }

    // Release their active case assignments back to the triage queue
    const Case = require('../models/Case');
    await Case.updateMany(
      { assignedCounsellor: target._id, status: { $in: ['new', 'triaged', 'in_progress', 'under_review'] } },
      { $set: { assignedCounsellor: null } }
    ).catch(() => {});

    // Release open counselling appointments back to unassigned
    await CounsellingAppointment.updateMany(
      { counsellorId: target._id, status: { $in: ['pending', 'accepted', 'rescheduled', 'confirmed'] } },
      { $set: { counsellorId: null } }
    ).catch(() => {});

    await User.findByIdAndDelete(target._id);
    audit(req.user, 'counselling_member_deleted', target._id, { name: target.name, email: target.email });
    res.json({ success: true, message: 'Team member deleted' });
  } catch (error) {
    next(error);
  }
};

const getTeamPhoto = async (req, res, next) => {
  try {
    const filename = path.basename(req.params.filename || '');
    const filePath = path.join(PROFILES_DIR, filename);
    if (!filename || !fs.existsSync(filePath)) {
      return res.status(404).json({ success: false, message: 'Photo not found' });
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  // employee
  createRequest,
  getMyAppointments,
  getAppointment,
  cancelAppointment,
  requestFollowUp,
  // counsellor
  getCounsellorAppointments,
  updateAppointmentStatus,
  getAvailability,
  updateAvailability,
  listSessions,
  createSession,
  getSession,
  updateSession,
  // messaging
  getMessages,
  sendMessage,
  // coordinator
  getAnalytics,
  getCoordinatorAppointments,
  getCounsellors,
  // team profiles
  listTeam,
  getMyTeamProfile,
  listTeamForManagement,
  updateMyTeamProfile,
  updateTeamProfile,
  createTeamMember,
  deleteTeamProfile,
  uploadTeamPhoto,
  getTeamPhoto,
};
