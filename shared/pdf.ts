import { PDFDocument } from 'pdf-lib';

export async function makePdf(pages: string[], title: string) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  for (const page of pages) {
    const image = await pdf.embedJpg(page);
    if (image.width !== 1240 || image.height !== 1754) throw Error('Invalid page');
    pdf.addPage([595,842]).drawImage(image,{x:0,y:0,width:595,height:842});
  }
  return pdf.save();
}
