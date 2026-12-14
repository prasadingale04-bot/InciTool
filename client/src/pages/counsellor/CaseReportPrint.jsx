import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Chip,
} from '@mui/material';
import { ArrowBack, Print } from '@mui/icons-material';
import { format } from 'date-fns';
import api from '../../services/api';
import { statusLabel, priorityMeta } from '../../utils/caseHelpers';

const fmtDate = (v) => (v ? format(new Date(v), 'MMMM dd, yyyy') : '—');
const fmtDT = (v) => (v ? format(new Date(v), 'MMMM dd, yyyy HH:mm') : '—');
const val = (v) => (v === null || v === undefined || v === '' ? '—' : String(v));

const PrintStyles = () => (
  <style>{`
    @media print {
      body * { visibility: hidden !important; }
      #case-report-print, #case-report-print * { visibility: visible !important; }
      #case-report-print {
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
        padding: 0 !important;
        margin: 0 !important;
        box-shadow: none !important;
        border: none !important;
      }
      .no-print { display: none !important; }
      .report-footer { position: fixed; bottom: 0; left: 0; right: 0; }
      .page-num { font-size: 0; }
      .page-num::after { content: counter(page); font-size: 10px; }
      @page { size: A4; margin: 18mm 16mm 20mm 16mm; }
    }
    @media screen {
      #case-report-print {
        max-width: 820px;
        margin: 24px auto;
        background: #fff;
        box-shadow: 0 4px 24px rgba(15,41,66,0.12);
        border: 1px solid #DCE4EC;
        padding: 48px 56px;
        box-sizing: border-box;
      }
    }
  `}</style>
);

const Row = ({ label, value: v, wide }) => (
  <Box sx={{ display: 'flex', borderBottom: '1px solid #E8EEF4', py: 0.9, breakInside: 'avoid' }}>
    <Typography sx={{ width: wide ? '100%' : '38%', fontSize: '12.5px', fontWeight: 600, color: '#5A6B7C', pr: 2 }}>
      {label}
    </Typography>
    {!wide && (
      <Typography sx={{ flex: 1, fontSize: '13px', color: '#16202A', whiteSpace: 'pre-wrap' }}>{val(v)}</Typography>
    )}
    {wide && (
      <Typography sx={{ flex: 1, fontSize: '13px', color: '#16202A', whiteSpace: 'pre-wrap' }}>{val(v)}</Typography>
    )}
  </Box>
);

const Block = ({ label, value: v }) => (
  <Box sx={{ mb: 2, breakInside: 'avoid' }}>
    <Typography sx={{ fontSize: '12px', fontWeight: 700, color: '#5A6B7C', textTransform: 'uppercase', letterSpacing: 0.6, mb: 0.4 }}>
      {label}
    </Typography>
    <Typography sx={{ fontSize: '13px', color: '#16202A', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>{val(v)}</Typography>
  </Box>
);

const Section = ({ letter, title, children }) => (
  <Box sx={{ mb: 4, breakInside: 'avoid-page' }}>
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, borderBottom: '2px solid #0F2942', pb: 1, mb: 2 }}>
      <Box sx={{ bgcolor: '#0F2942', color: '#fff', fontSize: '12px', fontWeight: 700, px: 1.2, py: 0.3, borderRadius: 1 }}>
        {letter}
      </Box>
      <Typography sx={{ fontSize: '15px', fontWeight: 700, color: '#0F2942' }}>{title}</Typography>
    </Box>
    {children}
  </Box>
);

const CaseReportPrint = () => {
  const { id, reportId } = useParams();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [caseData, setCaseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(`/api/cases/${id}/reports/${reportId}/pdf`);
        setReport(res.data.data.report);
        setCaseData(res.data.data.case);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load report');
      } finally {
        setLoading(false);
      }
    })();
  }, [id, reportId]);

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}><CircularProgress /></Box>;
  }
  if (error || !report) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error" sx={{ mb: 2 }}>{error || 'Report not found'}</Alert>
        <Button startIcon={<ArrowBack />} onClick={() => navigate(`/dashboard/counsellor/cases/${id}`)}>Back</Button>
      </Box>
    );
  }

  const d = report.data || {};
  const c = caseData || {};
  const isAnonymous = d.reporter?.type === 'anonymous';
  const pr = priorityMeta(c.priority);
  const generatedAt = new Date().toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' });

  return (
    <Box>
      <PrintStyles />
      <Box className="no-print" sx={{ maxWidth: 820, mx: 'auto', mt: 2, mb: 2, display: 'flex', gap: 1.5, alignItems: 'center' }}>
        <Button startIcon={<ArrowBack />} onClick={() => navigate(`/dashboard/counsellor/cases/${id}/report/${reportId}`)}>
          Back to Report
        </Button>
        <Button variant="contained" startIcon={<Print />} onClick={() => window.print()}>
          Print / Save as PDF
        </Button>
        <Chip label={`${report.status === 'finalized' ? 'Finalized' : 'Draft'} · v${report.version}`} color={report.status === 'finalized' ? 'success' : 'warning'} sx={{ ml: 'auto' }} />
      </Box>

      <Box id="case-report-print">
        {/* Letterhead */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #0F2942', pb: 2, mb: 3 }}>
          <Box>
            <Typography sx={{ fontSize: '22px', fontWeight: 800, color: '#0F2942', letterSpacing: 0.5 }}>
              InciTool
            </Typography>
            <Typography sx={{ fontSize: '11px', color: '#5A6B7C', letterSpacing: 1, textTransform: 'uppercase' }}>
              Confidential Incident Reporting & Investigation
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography sx={{ fontSize: '16px', fontWeight: 800, color: '#1E6B7B', textTransform: 'uppercase', letterSpacing: 1 }}>
              Confidential Case Report
            </Typography>
            <Typography sx={{ fontSize: '11.5px', color: '#5A6B7B' }}>
              Report v{report.version} · {report.status === 'finalized' ? 'Finalized' : 'Draft'}
            </Typography>
          </Box>
        </Box>

        {/* Meta strip */}
        <Box sx={{ display: 'flex', gap: 4, bgcolor: '#F4F7FA', border: '1px solid #DCE4EC', borderRadius: 1.5, p: 2, mb: 4 }}>
          <Box><Typography sx={{ fontSize: '10.5px', color: '#5A6B7B', textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: 700 }}>Case ID</Typography><Typography sx={{ fontSize: '13px', fontWeight: 700, color: '#0F2942' }}>{val(d.caseInfo?.caseId)}</Typography></Box>
          <Box><Typography sx={{ fontSize: '10.5px', color: '#5A6B7C', textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: 700 }}>Report ID</Typography><Typography sx={{ fontSize: '13px', fontWeight: 700, color: '#0F2942' }}>{val(d.caseInfo?.reportId)}</Typography></Box>
          <Box><Typography sx={{ fontSize: '10.5px', color: '#5A6B7C', textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: 700 }}>Priority</Typography><Typography sx={{ fontSize: '13px', fontWeight: 700, color: '#0F2942' }}>{pr.label}</Typography></Box>
          <Box><Typography sx={{ fontSize: '10.5px', color: '#5A6B7C', textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: 700 }}>Generated</Typography><Typography sx={{ fontSize: '13px', fontWeight: 700, color: '#0F2942' }}>{generatedAt}</Typography></Box>
        </Box>

        {isAnonymous && (
          <Box sx={{ border: '1px solid #C9D4F5', bgcolor: '#E8EEFF', borderRadius: 1.5, p: 1.8, mb: 3 }}>
            <Typography sx={{ fontSize: '12px', fontWeight: 700, color: '#2B3A67' }}>
              Confidentiality: This report relates to an anonymous submission. Reporter identity has been withheld in accordance with platform privacy policy.
            </Typography>
          </Box>
        )}

        {/* A. Case Information */}
        <Section letter="A" title="Case Information">
          <Row label="Case ID" value={d.caseInfo?.caseId} />
          <Row label="Report ID" value={d.caseInfo?.reportId} />
          <Row label="Case Title" value={d.caseInfo?.title} />
          <Row label="Incident Category" value={d.caseInfo?.category} />
          <Row label="Incident Date" value={fmtDate(d.caseInfo?.incidentDate)} />
          <Row label="Report Submission Date" value={fmtDate(d.caseInfo?.submittedAt)} />
          <Row label="Department" value={d.caseInfo?.department} />
          <Row label="Case Priority" value={pr.label} />
          <Row label="Current Case Status" value={statusLabel(d.caseInfo?.status || c.status)} />
        </Section>

        {/* B. Reporter Information */}
        <Section letter="B" title="Reporter Information">
          <Row label="Reporter Type" value={isAnonymous ? 'Anonymous' : 'Identified'} />
          <Row label="Reporter Name" value={isAnonymous ? 'Withheld (anonymous)' : d.reporter?.name} />
          <Row label="Employee ID" value={d.reporter?.employeeId} />
          <Row label="Department" value={d.reporter?.department} />
          <Row label="Contact Information" value={isAnonymous ? 'Withheld (anonymous)' : d.reporter?.contact} />
        </Section>

        {/* C. Incident Details */}
        <Section letter="C" title="Incident Details">
          <Block label="Incident Description" value={d.incident?.description} />
          <Row label="Incident Location" value={d.incident?.location} />
          <Row label="Date & Time of Incident" value={fmtDT(d.caseInfo?.incidentDate)} />
          <Row label="People Involved" value={d.incident?.personsInvolved} />
          <Block label="Witnesses" value={d.incident?.witnesses} />
          {d.incident?.attachments?.length > 0 && (
            <Block label="Supporting Documents & Attachments" value={d.incident.attachments.map((a) => `• ${a.name}${a.size ? ` (${(a.size / 1024).toFixed(0)} KB)` : ''}`).join('\n')} />
          )}
        </Section>

        {/* D. Investigation Details */}
        <Section letter="D" title="Investigation Details">
          <Row label="Assigned Counsellor" value={d.investigation?.counsellorName} />
          <Row label="Investigation Start Date" value={fmtDate(d.investigation?.startDate)} />
          <Row label="Investigation Completion Date" value={fmtDate(d.investigation?.completionDate)} />
          <Block label="Investigation Methodology" value={d.investigation?.methodology} />
          <Block label="People Interviewed" value={d.investigation?.peopleInterviewed} />
          <Block label="Investigation Activities" value={d.investigation?.activities} />
          <Block label="Evidence Reviewed" value={d.investigation?.evidenceReviewed} />
        </Section>

        {/* E. Evidence and Findings */}
        <Section letter="E" title="Evidence and Findings">
          <Block label="Evidence Description" value={d.evidence?.description} />
          <Row label="Evidence Type" value={d.evidence?.type} />
          <Row label="Evidence Reference" value={d.evidence?.reference} />
          <Block label="Witness Statements" value={d.evidence?.witnessStatements} />
          <Block label="Investigation Observations" value={d.evidence?.observations} />
          <Block label="Key Findings" value={d.evidence?.keyFindings} />
        </Section>

        {/* F. Investigation Outcome */}
        <Section letter="F" title="Investigation Outcome">
          <Row label="Outcome" value={d.outcome?.result} />
          <Block label="Detailed Findings" value={d.outcome?.detailedFindings} />
          <Block label="Reason for the Conclusion" value={d.outcome?.reason} />
          <Block label="Supporting Evidence" value={d.outcome?.supportingEvidence} />
          <Block label="Counsellor's Observations" value={d.outcome?.observations} />
        </Section>

        {/* G. Recommendations */}
        <Section letter="G" title="Recommendations and Corrective Actions">
          <Block label="Recommended Actions" value={d.recommendations?.actions} />
          <Block label="Corrective Measures" value={d.recommendations?.corrective} />
          <Block label="Preventive Measures" value={d.recommendations?.preventive} />
          <Row label="Responsible Department / Person" value={d.recommendations?.responsible} />
          <Row label="Recommended Completion Date" value={fmtDate(d.recommendations?.completionDate)} />
          <Block label="Follow-up Requirements" value={d.recommendations?.followUp} />
        </Section>

        {/* H. Case Closure */}
        <Section letter="H" title="Case Closure Details">
          <Block label="Final Resolution Summary" value={d.closure?.summary} />
          <Row label="Case Closure Date" value={fmtDate(d.closure?.closureDate || report.submittedAt)} />
          <Row label="Closed By" value={d.closure?.closedBy} />
          <Row label="Management Review Status" value={d.closure?.managementReview} />
          <Block label="Additional Remarks" value={d.closure?.remarks} />
        </Section>

        {/* I. Counsellor Declaration */}
        <Section letter="I" title="Counsellor Declaration">
          <Row label="Counsellor Name" value={d.declaration?.counsellorName} />
          <Row label="Counsellor ID" value={d.declaration?.counsellorId} />
          <Block label="Declaration" value={d.declaration?.statement} />
          <Box sx={{ mt: 3, borderTop: '1px solid #16202A', pt: 1.5, breakInside: 'avoid' }}>
            <Typography sx={{ fontSize: '15px', fontStyle: 'italic', fontFamily: 'Georgia, serif', color: '#0F2942' }}>
              {val(d.declaration?.signature)}
            </Typography>
            <Typography sx={{ fontSize: '11px', color: '#5A6B7C' }}>
              Digital signature · {fmtDT(d.declaration?.submittedAt || report.submittedAt)}
            </Typography>
          </Box>
        </Section>

        {/* Footer (repeats on every printed page) */}
        <Box className="report-footer" sx={{ borderTop: '1px solid #DCE4EC', pt: 1.5, mt: 6 }}>
          <Typography sx={{ fontSize: '10px', color: '#5A6B7C', textAlign: 'center', lineHeight: 1.5 }}>
            CONFIDENTIAL — This document contains sensitive information and is intended solely for authorized personnel.
            Unauthorized disclosure, copying, or distribution is prohibited. InciTool · Generated {generatedAt}
            {' '}· Page <span className="page-num">1</span>
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default CaseReportPrint;
