import jsPDF from 'jspdf';
import { ActionPlan } from './types';

export function generatePlanPDF(plan: ActionPlan): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 14;

  // Header Bar (Deep Navy with white text)
  doc.setFillColor(15, 41, 74); // #0F294A
  doc.rect(0, 0, pageWidth, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('HAQ — Government Benefits Navigator', 15, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Personalised Welfare Scheme Application Plan & Document Checklist', 15, 18);
  doc.text(`Generated: ${plan.generatedAt}`, pageWidth - 15, 18, { align: 'right' });

  y = 34;

  // Applicant Summary Box
  doc.setFillColor(248, 250, 252); // #F8FAFC
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(15, y, pageWidth - 30, 24, 2, 2, 'FD');

  doc.setTextColor(15, 41, 74);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('APPLICANT PROFILE SUMMARY', 20, y + 6.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);

  const ageText = plan.userProfile.age ? `${plan.userProfile.age} Years` : 'Not specified';
  const stateText = plan.userProfile.state || 'All India';
  const incomeText = plan.userProfile.incomeLevel ? plan.userProfile.incomeLevel.toUpperCase() : 'LOW INCOME';
  const situationText = plan.userProfile.familySituation ? plan.userProfile.familySituation.toUpperCase() : 'INDIVIDUAL';

  doc.text(`Age: ${ageText}   |   State: ${stateText}   |   Category: ${situationText}   |   Income: ${incomeText}`, 20, y + 13);
  doc.text(`Existing Pension Status: ${plan.userProfile.existingBenefits.join(', ') || 'None reported'}`, 20, y + 19);

  y += 30;

  // Target Scheme Card
  doc.setFillColor(240, 253, 250); // Teal 50
  doc.setDrawColor(153, 246, 228);
  doc.roundedRect(15, y, pageWidth - 30, 28, 2, 2, 'FD');

  doc.setTextColor(15, 41, 74);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(plan.scheme.name, 20, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(13, 148, 136); // Teal 600
  doc.text(`Category: ${plan.scheme.category}  |  Level: ${plan.scheme.level}`, 20, y + 13);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  const benefitLines = doc.splitTextToSize(`Benefit: ${plan.scheme.benefit}`, pageWidth - 40);
  doc.text(benefitLines, 20, y + 19);

  y += 34;

  // Immediate Next Action Box
  doc.setFillColor(255, 251, 235); // Amber 50
  doc.setDrawColor(253, 230, 138);
  doc.roundedRect(15, y, pageWidth - 30, 16, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(180, 83, 9);
  doc.text('IMMEDIATE NEXT ACTION:', 20, y + 5.5);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(69, 26, 3);
  const actionLines = doc.splitTextToSize(plan.immediateNextAction, pageWidth - 40);
  doc.text(actionLines, 20, y + 11);

  y += 22;

  // 1. Required Documents Checklist
  doc.setTextColor(15, 41, 74);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('1. REQUIRED DOCUMENTS CHECKLIST', 15, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);

  plan.documentsToCollect.forEach((docItem) => {
    // Checkbox square
    doc.setDrawColor(100, 116, 139);
    doc.rect(17, y - 3, 3.5, 3.5);

    const docTitle = `${docItem.name} ${docItem.mandatory ? '(Mandatory)' : '(Optional)'}`;
    doc.setFont('helvetica', 'bold');
    doc.text(docTitle, 23, y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text(`- ${docItem.description}`, 23 + doc.getTextWidth(docTitle) + 2, y);
    doc.setTextColor(15, 23, 42);
    y += 6;
  });

  y += 4;

  // 2. Step-by-Step Roadmap
  doc.setTextColor(15, 41, 74);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('2. STEP-BY-STEP APPLICATION ROADMAP', 15, y);
  y += 6;

  plan.orderedSteps.forEach((step) => {
    doc.setFillColor(15, 41, 74);
    doc.circle(18.5, y - 1, 2.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.text(step.stepNumber.toString(), 17.5, y);

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`${step.title} (${step.timeline})`, 24, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    const stepDesc = doc.splitTextToSize(step.description, pageWidth - 42);
    doc.text(stepDesc, 24, y + 4.5);

    y += 5 + stepDesc.length * 4;
  });

  y += 2;

  // Application Route
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(15, y, pageWidth - 30, 16, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 41, 74);
  doc.text('Online Application Portal:', 20, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(13, 148, 136);
  doc.text(plan.officeAndPortal.portalUrl, 56, y + 6);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 41, 74);
  doc.text('Offline Centers:', 20, y + 12);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);
  doc.text(plan.officeAndPortal.offlineOffice, 45, y + 12);

  // Footer & Mandatory Civic Disclaimer
  const footerY = 282;
  doc.setDrawColor(226, 232, 240);
  doc.line(15, footerY - 5, pageWidth - 15, footerY - 5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(180, 83, 9);
  doc.text(
    'IMPORTANT NOTICE: This is guidance only. Final eligibility and approval are decided by the official government department.',
    pageWidth / 2,
    footerY,
    { align: 'center' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'HAQ Prototype — Voice-First Civic Tech for India • No sensitive personal data stored',
    pageWidth / 2,
    footerY + 4,
    { align: 'center' }
  );

  const filename = `HAQ_Application_Plan_${plan.scheme.id}.pdf`;
  doc.save(filename);
}

export function generatePlanPlainText(plan: ActionPlan): string {
  const lines: string[] = [
    `==================================================`,
    `HAQ — GOVERNMENT BENEFITS NAVIGATOR`,
    `Personalised Application Plan & Document Checklist`,
    `Generated: ${plan.generatedAt}`,
    `==================================================`,
    ``,
    `SCHEME NAME: ${plan.scheme.name}`,
    `CATEGORY: ${plan.scheme.category} (${plan.scheme.level})`,
    `BENEFIT: ${plan.scheme.benefit}`,
    `OFFICIAL PORTAL: ${plan.scheme.officialPortalUrl}`,
    ``,
    `--- APPLICANT PROFILE SUMMARY ---`,
    `Age: ${plan.userProfile.age ?? 'Not specified'}`,
    `State: ${plan.userProfile.state ?? 'All India'}`,
    `Income Level: ${plan.userProfile.incomeLevel ?? 'Low Income'}`,
    `Beneficiary Type: ${plan.userProfile.familySituation ?? 'Individual'}`,
    `Existing Benefits: ${plan.userProfile.existingBenefits.join(', ') || 'None reported'}`,
    ``,
    `--- IMMEDIATE NEXT ACTION ---`,
    plan.immediateNextAction,
    ``,
    `--- 1. REQUIRED DOCUMENTS CHECKLIST ---`,
    ...plan.documentsToCollect.map(
      (d, i) => `[ ] ${i + 1}. ${d.name} (${d.mandatory ? 'Mandatory' : 'Optional'}) - ${d.description}`
    ),
    ``,
    `--- 2. STEP-BY-STEP APPLICATION ROADMAP ---`,
    ...plan.orderedSteps.map(
      (s) => `Step ${s.stepNumber}: ${s.title} (${s.timeline})\n  -> ${s.description}`
    ),
    ``,
    `--- 3. APPLICATION CENTRES ---`,
    `Online: ${plan.officeAndPortal.portalUrl}`,
    `Offline: ${plan.officeAndPortal.offlineOffice}`,
    ``,
    `--- IMPORTANT WARNINGS ---`,
    ...plan.warningsAndLimitations.map((w) => `* ${w}`),
    ``,
    `--------------------------------------------------`,
    `DISCLAIMER: This is guidance only. Final eligibility and approval are decided by the official government department.`,
    `==================================================`
  ];

  return lines.join('\n');
}
