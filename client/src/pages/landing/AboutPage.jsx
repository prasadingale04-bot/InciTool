import React from 'react';
import {
  Box,
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
} from '@mui/material';
import {
  ExpandMore,
  VisibilityOff,
  Person,
  SupportAgent,
  DashboardCustomize,
  Lock,
  AdminPanelSettings,
  History,
  Hub,
} from '@mui/icons-material';
import Navbar from '../../components/landing/Navbar';
import Footer from '../../components/landing/Footer';

const SectionTitle = ({ children }) => (
  <Typography variant="h4" fontWeight={700} sx={{ color: '#0F2942', mb: 2 }}>
    {children}
  </Typography>
);

const AboutPage = () => {
  const roles = [
    {
      icon: <Person sx={{ fontSize: 40, color: '#1E6B7B' }} />,
      title: 'Reporter',
      points: [
        'Submit incidents anonymously or with their identity',
        'Track case status and permitted updates',
        'Exchange confidential messages with their counsellor',
        'Receive notifications about case activity',
      ],
    },
    {
      icon: <SupportAgent sx={{ fontSize: 40, color: '#1E6B7B' }} />,
      title: 'Confidential Counsellor',
      points: [
        'Review incoming reports and triage severity',
        'Investigate assigned cases with internal notes',
        'Maintain the case timeline and status lifecycle',
        'Communicate securely within each case',
      ],
    },
    {
      icon: <DashboardCustomize sx={{ fontSize: 40, color: '#1E6B7B' }} />,
      title: 'Counselling Administrator',
      points: [
        'Assign cases to counsellors and monitor workload',
        'Review organization-wide case analytics',
        'Access the audit log for accountability',
        'Oversee escalations and resolved cases',
      ],
    },
  ];

  const protections = [
    {
      icon: <VisibilityOff />,
      title: 'Identity separation',
      desc: 'Anonymous reports carry no reporter identity anywhere in the system — counsellors see only the report content and a private tracking ID.',
    },
    {
      icon: <AdminPanelSettings />,
      title: 'Role-based access control',
      desc: 'Each role sees only the data required for its duties. Reporters never see other cases; counsellors see only their assignments and the triage queue.',
    },
    {
      icon: <Lock />,
      title: 'Two-factor authentication',
      desc: 'Counsellor and counselling administrator accounts require a second verification step at sign-in, protecting sensitive case data even if credentials leak.',
    },
    {
      icon: <History />,
      title: 'Immutable-style audit trail',
      desc: 'Logins, assignments, status changes, notes, and messages are recorded with actor, role, timestamp, and case reference.',
    },
  ];

  const faqs = [
    {
      q: 'How does anonymous reporting work?',
      a: 'When you choose anonymous reporting, InciTool does not collect or store your name, email, or account. Your report enters the same confidential review queue, and you receive a private tracking ID (e.g. AT-XXXX-XXXX) to reference it. The ID cannot be used to identify you.',
    },
    {
      q: 'Who can see my report?',
      a: 'Only authorized Confidential Counsellors (for triage and investigation) and the Counselling Administrator (for oversight) can access case content. Other reporters and the public cannot view your report.',
    },
    {
      q: 'Can I track my anonymous report later?',
      a: 'Yes — use your anonymous tracking ID. It lets the process reference your report without revealing who submitted it. Keep the ID private; it is the only link to your submission.',
    },
    {
      q: 'What happens to my data after a case is closed?',
      a: 'Closed and archived cases are retained for audit and compliance purposes, accessible only to authorized roles. Retention and deletion follow your organization\u2019s data handling policy.',
    },
    {
      q: 'How are counsellors assigned to cases?',
      a: 'The Counselling Administrator reviews the triage queue and assigns each case to a Confidential Counsellor, balancing workload. Assignments and every subsequent action are recorded in the audit log.',
    },
    {
      q: 'Is communication inside a case private?',
      a: 'Yes. Case messages are scoped to that case and visible only to the reporter (if identified), the assigned counsellor, and the Counselling Administrator. All messages are confidentiality-marked.',
    },
    {
      q: 'What does the audit log record?',
      a: 'Critical actions: logins and 2FA events, report creation, status and priority changes, case assignments, investigation notes, messages, and archival — each with actor, role, timestamp, and case reference.',
    },
  ];

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#F4F7FA' }}>
      <Navbar />
      <Box sx={{ flexGrow: 1 }}>
        {/* Hero */}
        <Box sx={{ py: { xs: 6, md: 9 }, background: 'linear-gradient(135deg, #0F2942 0%, #1E3A55 100%)', color: '#fff' }}>
          <Container maxWidth="lg">
            <Chip icon={<Hub sx={{ fontSize: 16 }} />} label="About InciTool" sx={{ mb: 2, bgcolor: 'rgba(255,255,255,0.12)', color: '#fff' }} />
            <Typography variant="h3" fontWeight={700} sx={{ mb: 2, fontSize: { xs: '1.9rem', md: '2.6rem' } }}>
              Why InciTool exists
            </Typography>
            <Typography variant="h6" sx={{ maxWidth: 760, color: '#C7D3E0', fontWeight: 400, lineHeight: 1.7 }}>
              Most organizations still handle incidents through fragmented channels — emails,
              suggestion boxes, and informal conversations. Reports get lost, identities leak,
              and investigations lack structure. InciTool replaces that with a single,
              auditable, confidential case management workflow.
            </Typography>
          </Container>
        </Box>

        <Container maxWidth="lg" sx={{ py: { xs: 6, md: 8 } }}>
          {/* Purpose */}
          <SectionTitle>The problem we solve</SectionTitle>
          <Grid container spacing={3} sx={{ mb: 6 }}>
            {[
              ['Fragmented channels', 'Reports scattered across inboxes and verbal complaints with no tracking or ownership.'],
              ['Identity risk', 'People stay silent because reporting can expose them to retaliation.'],
              ['No audit trail', 'When cases are handled informally, accountability and consistency disappear.'],
              ['Unstructured investigations', 'Without a defined lifecycle, cases stall, notes scatter, and outcomes vary.'],
            ].map(([title, desc]) => (
              <Grid item xs={12} sm={6} md={3} key={title}>
                <Card elevation={0} sx={{ height: '100%', border: '1px solid #DCE4EC', borderRadius: 3 }}>
                  <CardContent>
                    <Typography variant="subtitle1" fontWeight={700} sx={{ color: '#B42318', mb: 1 }}>{title}</Typography>
                    <Typography variant="body2" color="text.secondary">{desc}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Reporting modes */}
          <SectionTitle>Anonymous vs. identified reporting</SectionTitle>
          <Grid container spacing={3} sx={{ mb: 6 }}>
            <Grid item xs={12} md={6}>
              <Card elevation={0} sx={{ height: '100%', border: '1px solid #DCE4EC', borderRadius: 3 }}>
                <CardContent sx={{ p: 4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                    <VisibilityOff sx={{ color: '#2B3A67', fontSize: 32 }} />
                    <Typography variant="h6" fontWeight={700} sx={{ color: '#0F2942' }}>Anonymous Reporting</Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.8 }} paragraph>
                    No account, name, or contact details are collected. The report enters the
                    same confidential triage queue and is referenced by a private tracking ID.
                    Counselors investigate the content — never the person.
                  </Typography>
                  <Chip size="small" label="Identity never stored" sx={{ bgcolor: '#E8EEFF', color: '#2B3A67', fontWeight: 600 }} />
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card elevation={0} sx={{ height: '100%', border: '1px solid #DCE4EC', borderRadius: 3 }}>
                <CardContent sx={{ p: 4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                    <Person sx={{ color: '#1E6B7B', fontSize: 32 }} />
                    <Typography variant="h6" fontWeight={700} sx={{ color: '#0F2942' }}>Identified Reporting</Typography>
                  </Box>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.8 }} paragraph>
                    Registered reporters submit under their identity, enabling direct secure
                    messaging with their assigned counsellor, status notifications, and a full
                    personal report history — all still confined to authorized roles.
                  </Typography>
                  <Chip size="small" label="Secure two-way channel" sx={{ bgcolor: '#E3F0F2', color: '#1E6B7B', fontWeight: 600 }} />
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Privacy & access */}
          <SectionTitle>Privacy &amp; access control</SectionTitle>
          <Grid container spacing={3} sx={{ mb: 6 }}>
            {protections.map((p) => (
              <Grid item xs={12} sm={6} md={3} key={p.title}>
                <Card elevation={0} sx={{ height: '100%', border: '1px solid #DCE4EC', borderRadius: 3 }}>
                  <CardContent>
                    <Box sx={{ color: '#1E6B7B', mb: 1.5 }}>{p.icon}</Box>
                    <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1, color: '#0F2942' }}>{p.title}</Typography>
                    <Typography variant="body2" color="text.secondary">{p.desc}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Roles */}
          <SectionTitle>Three roles, clear boundaries</SectionTitle>
          <Grid container spacing={3} sx={{ mb: 6 }}>
            {roles.map((r) => (
              <Grid item xs={12} md={4} key={r.title}>
                <Card elevation={0} sx={{ height: '100%', border: '1px solid #DCE4EC', borderRadius: 3 }}>
                  <CardContent sx={{ p: 3.5 }}>
                    <Box sx={{ mb: 2 }}>{r.icon}</Box>
                    <Typography variant="h6" fontWeight={700} sx={{ mb: 1.5, color: '#0F2942' }}>{r.title}</Typography>
                    <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
                      {r.points.map((pt) => (
                        <Typography component="li" variant="body2" color="text.secondary" key={pt} sx={{ mb: 0.8, lineHeight: 1.6 }}>
                          {pt}
                        </Typography>
                      ))}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* FAQ */}
          <SectionTitle>Frequently asked questions</SectionTitle>
          <Card elevation={0} sx={{ border: '1px solid #DCE4EC', borderRadius: 3 }}>
            {faqs.map((f, i) => (
              <Accordion key={i} disableGutters elevation={0} sx={{ '&:before': { display: 'none' }, borderBottom: i < faqs.length - 1 ? '1px solid #DCE4EC' : 'none' }}>
                <AccordionSummary expandIcon={<ExpandMore />} sx={{ '& .MuiAccordionSummary-content': { my: 1 } }}>
                  <Typography fontWeight={600} sx={{ color: '#16202A' }}>{f.q}</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.8 }}>{f.a}</Typography>
                </AccordionDetails>
              </Accordion>
            ))}
          </Card>
        </Container>
      </Box>
      <Footer />
    </Box>
  );
};

export default AboutPage;
