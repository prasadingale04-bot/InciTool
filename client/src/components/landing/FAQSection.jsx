import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';

const FAQSection = () => {
  const [expanded, setExpanded] = useState(false);

  const handleChange = (panel) => (event, isExpanded) => {
    setExpanded(isExpanded ? panel : false);
  };

  const faqs = [
    {
      id: 'panel1',
      question: 'What is InciTool?',
      answer: 'InciTool is a digital platform for confidential incident reporting, investigation, case management, secure communication, and reporting.',
    },
    {
      id: 'panel2',
      question: 'Can I submit an anonymous report?',
      answer: 'Yes. The platform is designed to support both anonymous and identified reporting.',
    },
    {
      id: 'panel3',
      question: 'Who can access my report?',
      answer: 'Access should be restricted according to the platform\'s role-based permissions.',
    },
    {
      id: 'panel4',
      question: 'Can I track my report?',
      answer: 'The platform supports report/case tracking according to the applicable reporting workflow and permissions.',
    },
    {
      id: 'panel5',
      question: 'How are investigations managed?',
      answer: 'Authorized counsellors can activate cases, assign cases, maintain investigation notes, update statuses, communicate securely, and maintain case history.',
    },
    {
      id: 'panel6',
      question: 'Does InciTool use Two-Factor Authentication?',
      answer: 'Yes. Two-Factor Authentication is part of the proposed authentication architecture.',
    },
    {
      id: 'panel7',
      question: 'Are activities recorded?',
      answer: 'Critical activities are intended to be recorded through audit logging.',
    },
  ];

  return (
    <Box sx={{ py: { xs: 8, md: 12 }, backgroundColor: 'white' }}>
      <Container maxWidth="lg">
        <Typography
          variant="h3"
          align="center"
          gutterBottom
          fontWeight={700}
          sx={{ mb: 2 }}
        >
          Frequently Asked Questions
        </Typography>
        <Typography
          variant="h6"
          align="center"
          color="text.secondary"
          sx={{ mb: 6 }}
        >
          Common questions about InciTool
        </Typography>

        <Box sx={{ maxWidth: 800, mx: 'auto' }}>
          {faqs.map((faq) => (
            <Accordion
              key={faq.id}
              expanded={expanded === faq.id}
              onChange={handleChange(faq.id)}
              sx={{ mb: 2, boxShadow: 1 }}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ fontWeight: 600 }}>
                {faq.question}
              </AccordionSummary>
              <AccordionDetails sx={{ color: 'text.secondary' }}>
                {faq.answer}
              </AccordionDetails>
            </Accordion>
          ))}
        </Box>
      </Container>
    </Box>
  );
};

export default FAQSection;
