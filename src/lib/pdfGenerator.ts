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

  // Header Box (High Contrast Black Outline & White Background)
  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);
  doc.rect(15, y, pageWidth - 30, 20);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(0, 0, 0);
  doc.text('HAQ — WELFARE BENEFITS NAVIGATOR', 20, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Personalised Welfare Scheme Action Plan & Document Checklist', 20, y + 14);
  doc.text(`Date: ${plan.generatedAt}`, pageWidth - 20, y + 14, { align: 'right' });

  y += 26;

  // Applicant Summary Box
  doc.rect(15, y, pageWidth - 30, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('APPLICANT PROFILE SUMMARY', 20, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const ageText = plan.userProfile.age ? `${plan.userProfile.age} Years` : 'Unspecified';
  const stateText = plan.userProfile.state || 'All India';
  const incomeText = plan.userProfile.incomeLevel ? plan.userProfile.incomeLevel.toUpperCase() : 'LOW';
  const situationText = plan.userProfile.familySituation ? plan.userProfile.familySituation.toUpperCase() : 'INDIVIDUAL';

  doc.text(`Age: ${ageText}   |   State: ${stateText}   |   Beneficiary: ${situationText}   |   Income: ${incomeText}`, 20, y + 12);
  doc.text(`Existing Pension Status: ${plan.userProfile.existingBenefits.join(', ') || 'None reported'}`, 20, y + 18);

  y += 28;

  // Scheme Details Box
  doc.rect(15, y, pageWidth - 30, 28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(plan.scheme.name, 20, y + 7);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(`Category: ${plan.scheme.category}  |  Level: ${plan.scheme.level}`, 20, y + 13);

  doc.setFont('helvetica', 'normal');
  const benefitLines = doc.splitTextToSize(`Benefit: ${plan.scheme.benefit}`, pageWidth - 40);
  doc.text(benefitLines, 20, y + 19);

  y += 34;

  // Immediate Next Action Box
  doc.rect(15, y, pageWidth - 30, 16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('IMMEDIATE NEXT ACTION:', 20, y + 5.5);

  doc.setFont('helvetica', 'normal');
  const actionLines = doc.splitTextToSize(plan.immediateNextAction, pageWidth - 40);
  doc.text(actionLines, 20, y + 11);

  y += 22;

  // 1. Required Documents Checklist
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('1. REQUIRED DOCUMENTS CHECKLIST', 15, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);

  plan.documentsToCollect.forEach((docItem) => {
    // Checkbox square
    doc.rect(17, y - 3, 3.5, 3.5);

    const docTitle = `${docItem.name} ${docItem.mandatory ? '(Mandatory)' : '(Optional)'}`;
    doc.setFont('helvetica', 'bold');
    doc.text(docTitle, 23, y);
    doc.setFont('helvetica', 'normal');
    doc.text(`- ${docItem.description}`, 23 + doc.getTextWidth(docTitle) + 2, y);
    y += 6;
  });

  y += 4;

  // 2. Step-by-Step Roadmap
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('2. STEP-BY-STEP APPLICATION ROADMAP', 15, y);
  y += 6;

  plan.orderedSteps.forEach((step) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(`[Step ${step.stepNumber}] ${step.title} (${step.timeline})`, 17, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const stepDesc = doc.splitTextToSize(step.description, pageWidth - 35);
    doc.text(stepDesc, 17, y + 4.5);

    y += 5 + stepDesc.length * 4;
  });

  y += 2;

  // Where to Apply Box
  doc.rect(15, y, pageWidth - 30, 15);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Online Portal:', 20, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.text(plan.officeAndPortal.portalUrl, 42, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Offline Centers:', 20, y + 11);
  doc.setFont('helvetica', 'normal');
  doc.text(plan.officeAndPortal.offlineOffice, 45, y + 11);

  // Footer & Disclaimer
  const footerY = 282;
  doc.line(15, footerY - 4, pageWidth - 15, footerY - 4);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(
    'IMPORTANT: This is guidance only. Final eligibility and approval are decided by the official government department.',
    pageWidth / 2,
    footerY,
    { align: 'center' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(
    'HAQ Prototype • Minimal High-Contrast Civic Interface • No confidential government data stored',
    pageWidth / 2,
    footerY + 4,
    { align: 'center' }
  );

  // Save PDF
  const filename = `HAQ_Action_Plan_${plan.scheme.id}.pdf`;
  doc.save(filename);
}

export function generatePlanPlainText(plan: ActionPlan): string {
  const lines: string[] = [
    `==================================================`,
    `HAQ — GOVERNMENT BENEFITS NAVIGATOR`,
    `Personalised Action Plan & Document Checklist`,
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
    `Beneficiary: ${plan.userProfile.familySituation ?? 'Individual'}`,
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
