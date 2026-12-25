import {
  Document,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { CourtReportModel, CourtReportSection } from "./courtReport";

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

function cell(text: string, bold = false) {
  return new TableCell({
    width: { size: 1500, type: WidthType.DXA },
    children: [new Paragraph({ children: [new TextRun({ text, bold, size: 18 })] })],
  });
}

export async function exportCourtReportDocx(
  report: CourtReportModel,
  sections: CourtReportSection[],
  fileName: string
): Promise<Blob> {
  const children: (Paragraph | Table)[] = [
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [new TextRun({ text: report.title, bold: true })],
    }),
    new Paragraph({ children: [new TextRun({ text: report.generatedNote, italics: true })] }),
  ];

  sections.forEach((section, idx) => {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        children: [new TextRun({ text: `${section.id}. ${section.title}`, bold: true })],
      })
    );
    section.paragraphs.forEach((p) => {
      children.push(new Paragraph({ children: [new TextRun({ text: p, size: 22 })] }));
    });
    section.tables.forEach((table) => {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({ children: table.headers.map((h) => cell(h, true)) }),
            ...table.rows.map((row) => new TableRow({ children: row.map((v) => cell(v || "—")) })),
          ],
        })
      );
    });
    if (idx < sections.length - 1) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }
  });

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, fileName);
  return blob;
}

export function exportCourtReportPdf(
  report: CourtReportModel,
  sections: CourtReportSection[],
  fileName: string
): Blob {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  let y = 48;

  const ensure = (need: number) => {
    if (y + need > pdf.internal.pageSize.getHeight() - 40) {
      pdf.addPage();
      y = 48;
    }
  };

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(14);
  pdf.text(report.title, 40, y, { maxWidth: pageWidth - 80 });
  y += 28;
  pdf.setFont("helvetica", "italic");
  pdf.setFontSize(9);
  const note = pdf.splitTextToSize(report.generatedNote, pageWidth - 80);
  pdf.text(note, 40, y);
  y += note.length * 12 + 10;

  sections.forEach((section) => {
    ensure(40);
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(12);
    pdf.text(`${section.id}. ${section.title}`, 40, y);
    y += 16;
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    section.paragraphs.forEach((p) => {
      const lines = pdf.splitTextToSize(p, pageWidth - 80);
      ensure(lines.length * 12 + 6);
      pdf.text(lines, 40, y);
      y += lines.length * 12 + 6;
    });
    section.tables.forEach((table) => {
      autoTable(pdf, {
        startY: y,
        head: [table.headers],
        body: table.rows,
        styles: { fontSize: 7, cellPadding: 3, overflow: "linebreak" },
        headStyles: { fillColor: [19, 44, 80] },
        margin: { left: 40, right: 40 },
      });
      y = ((pdf as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y) + 16;
    });
    y += 8;
  });

  const blob = pdf.output("blob");
  downloadBlob(blob, fileName);
  return blob;
}
