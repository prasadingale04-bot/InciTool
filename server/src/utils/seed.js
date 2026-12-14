require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Report = require('../models/Report');
const Case = require('../models/Case');
const Message = require('../models/Message');
const Notification = require('../models/Notification');

const connectDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected');
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};

const seedUsers = async () => {
  console.log('Seeding users...');

  const reporterHash = await bcrypt.hash('password123', 10);
  const coordinatorHash = await bcrypt.hash('Saad@123', 10);

  const users = [
    {
      name: 'Aarav Sharma',
      email: 'reporter@incitool.demo',
      passwordHash: reporterHash,
      role: 'reporter',
      isEmailVerified: true,
    },
    {
      name: 'Priya Nair',
      email: 'counsellor@incitool.demo',
      passwordHash: reporterHash,
      role: 'counsellor',
      isEmailVerified: true,
    },
    {
      name: 'Prasad Ingale',
      email: 'prasadingales11@gmail.com',
      passwordHash: coordinatorHash,
      role: 'coordinator',
      isEmailVerified: true,
    },
  ];

  await User.deleteMany({});
  const createdUsers = await User.insertMany(users);
  console.log(`Created ${createdUsers.length} users`);

  return createdUsers;
};

const seedReports = async (users) => {
  console.log('Seeding reports...');

  const reporter = users.find(u => u.role === 'reporter');

  const reports = [
    {
      reportNumber: 'RPT-DEMO-001',
      title: 'Workplace Harassment Incident',
      description: 'Experienced inappropriate behavior from a colleague during a team meeting.',
      category: 'harassment',
      incidentDate: new Date('2024-01-15'),
      location: 'Office - Conference Room A',
      personsInvolved: 'John Doe',
      anonymous: false,
      reporterId: reporter._id,
      reporterName: reporter.name,
      reporterEmployeeId: 'EMP-1001',
      reporterDepartment: 'Engineering',
      status: 'active',
      priority: 'high',
      severity: 'high',
    },
    {
      reportNumber: 'RPT-DEMO-002',
      title: 'Equipment Theft',
      description: 'Personal laptop was stolen from the office desk.',
      category: 'theft',
      incidentDate: new Date('2024-01-20'),
      location: 'Office - Desk 42',
      anonymous: true,
      status: 'submitted',
      priority: 'medium',
      severity: 'medium',
      anonymousTrackingId: 'ANON-TRACKING-001',
    },
    {
      reportNumber: 'RPT-DEMO-003',
      title: 'Discrimination Concern',
      description: 'Felt discriminated against during the promotion process.',
      category: 'discrimination',
      incidentDate: new Date('2024-02-01'),
      location: 'HR Office',
      anonymous: false,
      reporterId: reporter._id,
      reporterName: reporter.name,
      reporterEmployeeId: 'EMP-1001',
      reporterDepartment: 'Engineering',
      status: 'resolved',
      priority: 'high',
      severity: 'high',
    },
  ];

  await Report.deleteMany({});
  const createdReports = await Report.insertMany(reports);
  console.log(`Created ${createdReports.length} reports`);

  return createdReports;
};

const seedCases = async (reports, users) => {
  console.log('Seeding cases...');

  const counsellor = users.find(u => u.role === 'counsellor');

  const cases = reports.map(report => ({
    caseNumber: report.reportNumber.replace('RPT', 'CASE'),
    reportId: report._id,
    assignedCounsellor: counsellor._id,
    status: report.status === 'resolved' ? 'resolved' : report.status === 'submitted' ? 'submitted' : 'assigned',
    priority: report.priority || 'medium',
    investigationNotes: [
      {
        content: 'Initial review completed. Need to gather more information.',
        author: counsellor._id,
        createdAt: new Date(),
      },
    ],
  }));

  await Case.deleteMany({});
  const createdCases = await Case.insertMany(cases);
  console.log(`Created ${createdCases.length} cases`);

  // Update reports with case references
  for (let i = 0; i < reports.length; i++) {
    await Report.findByIdAndUpdate(reports[i]._id, { caseId: createdCases[i]._id });
  }

  return createdCases;
};

const seedMessages = async (cases, users) => {
  console.log('Seeding messages...');

  const reporter = users.find(u => u.role === 'reporter');
  const counsellor = users.find(u => u.role === 'counsellor');

  const messages = [
    {
      caseId: cases[0]._id,
      senderId: reporter._id,
      receiverId: counsellor._id,
      content: 'Thank you for looking into my report. Is there any update?',
      readAt: new Date(),
    },
    {
      caseId: cases[0]._id,
      senderId: counsellor._id,
      receiverId: reporter._id,
      content: 'We are currently investigating the matter. We will contact you soon.',
      readAt: null,
    },
  ];

  await Message.deleteMany({});
  const createdMessages = await Message.insertMany(messages);
  console.log(`Created ${createdMessages.length} messages`);

  return createdMessages;
};

const seedNotifications = async (users) => {
  console.log('Seeding notifications...');

  const counsellor = users.find(u => u.role === 'counsellor');
  const reporter = users.find(u => u.role === 'reporter');

  const notifications = [
    {
      userId: counsellor._id,
      type: 'case_assigned',
      title: 'New Case Assigned',
      message: 'Case CASE-DEMO-001 has been assigned to you',
      relatedCaseId: null,
      isRead: false,
    },
    {
      userId: reporter._id,
      type: 'new_message',
      title: 'New Message',
      message: 'You have received a new message regarding your report',
      relatedCaseId: null,
      isRead: true,
    },
  ];

  await Notification.deleteMany({});
  const createdNotifications = await Notification.insertMany(notifications);
  console.log(`Created ${createdNotifications.length} notifications`);
};

const seed = async () => {
  try {
    await connectDatabase();

    const users = await seedUsers();
    const reports = await seedReports(users);
    const cases = await seedCases(reports, users);
    await seedMessages(cases, users);
    await seedNotifications(users);

    console.log('\n✅ Seed data created successfully!');
    console.log('\nDemo Credentials:');
    console.log('==================');
    console.log('Reporter: reporter@incitool.demo / password123');
    console.log('Counsellor: counsellor@incitool.demo / password123');
    console.log('Coordinator: prasadingales11@gmail.com / Saad@123');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seed();
