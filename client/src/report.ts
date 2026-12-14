import { answerText, visibleQuestions, type Answers, type ProjectConfig } from '../../shared/form';
import { makePdf } from '../../shared/pdf';

export async function report(config: ProjectConfig, answers: Answers) {
  await document.fonts.ready;
  const pages:string[] = [];

  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext('2d')!;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  let y = 0;
  function start() {
    ctx.fillStyle = 'white';
    ctx.fillRect(0,0,1240,1754);
    ctx.fillStyle = '#102e38';
    ctx.fillRect(0,0,1240,145);
    ctx.fillStyle = 'white';
    ctx.font = '700 34px Vazirmatn';
    ctx.fillText(config.projectName,1160,87,820);
    ctx.fillStyle = '#73dfcc';
    ctx.fillText('NEXORA',245,87);
    ctx.fillStyle = '#496371';
    ctx.font = '24px Vazirmatn';
    ctx.fillText(config.formTitle,1160,1700,830);
    ctx.fillText('صفحه ' + (pages.length+1).toLocaleString('fa'),210,1700);
    y = 206;
  }
  async function flush() {
    pages.push(canvas.toDataURL('image/jpeg',0.87).split(',')[1]);

  }
  async function room(height:number) {
    if (y + height > 1640) { await flush(); start(); }
  }
  start();
  for (const section of config.sections) {
    await room(190);
    ctx.fillStyle = '#def5f0';
    ctx.fillRect(70,y-39,1100,62);
    ctx.fillStyle = '#08675e';
    ctx.font = '700 31px Vazirmatn';
    ctx.fillText(section.title,1145,y+4,1040);
    y += 77;
    for (const q of visibleQuestions(section,answers)) {
      await room(100);
      ctx.font = '700 26px Vazirmatn';
      ctx.fillStyle = '#123545';
      ctx.fillText(q.label,1160,y,1080);
      y += 43;
      const font = '28px Vazirmatn';
      for (let rest of answerText(answers[q.id]).split(/\r?\n/)) {
        do {
          await room(30);
          ctx.font = font;
          ctx.fillStyle = '#364f60';
          let line = '';
          for (const char of rest) {
            if (ctx.measureText(line + char).width > 1070) break;
            line += char;
          }
          if (line.length < rest.length && line.lastIndexOf(' ') > 0)
            line = line.slice(0,line.lastIndexOf(' '));
          ctx.fillText(line,1160,y);
          rest = rest.slice(line.length).trimStart();
          y += 44;
        } while (rest);
      }
      y += 20;
    }
  }
  await flush();
  return {pages, blob:new Blob([new Uint8Array(await makePdf(pages,config.formTitle))],{type:'application/pdf'})};
}
