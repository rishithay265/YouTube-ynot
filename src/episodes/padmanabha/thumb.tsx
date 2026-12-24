import React from 'react';
import { AbsoluteFill } from 'remotion';
import { C, FONT, Hd, Painting, Paper } from './kit';

// Thumbnail for "ఆరో తలుపు": the closed door on the left, the seven dates on a register page on the right.
// Drawn at 1920×1080; render with --scale=0.6667 for a 1280×720 file.
//   npx remotion still src/padmanabha.entry.tsx PadmanabhaThumb out/padmanabha/thumbnail.png --scale=0.6667

const DATES: [string, string[]][] = [
  ['1990', ['జూన్ 8', 'జూలై 9']],
  ['2002', ['మార్చి 9', 'ఏప్రిల్ 17', 'ఏప్రిల్ 27', 'డిసెంబర్ 16', 'డిసెంబర్ 21']],
];

export const PadmanabhaThumb: React.FC = () => (
  <AbsoluteFill style={{ background: C.teak }}>
    <Painting id="01_door" fx={0.3} fy={0.5} z={1.12} />
    <AbsoluteFill style={{ background: 'linear-gradient(90deg, rgba(14,8,4,0) 30%, rgba(14,8,4,0.82) 56%, rgba(14,8,4,0.92) 100%)' }} />
    <AbsoluteFill style={{ background: 'linear-gradient(0deg, rgba(14,8,4,0.86) 0%, rgba(14,8,4,0) 34%)' }} />

    <div style={{ position: 'absolute', left: 54, top: 50, transform: 'rotate(-3deg)', background: C.red, color: C.cream, fontFamily: FONT.head, fontSize: 70, lineHeight: 1.4, padding: '14px 40px 0', borderRadius: 12, boxShadow: '0 12px 40px rgba(0,0,0,0.6)', whiteSpace: 'nowrap' }}>
      రహస్యం కాదు · రికార్డు
    </div>

    <Hd s={206} c={C.goldHi} style={{ position: 'absolute', left: 56, top: 760, whiteSpace: 'nowrap', textShadow: '0 6px 0 rgba(0,0,0,0.75), 0 10px 40px rgba(0,0,0,0.95)', WebkitTextStroke: '3px rgba(40,20,6,0.9)', paintOrder: 'stroke fill' }}>
      ఆరో తలుపు?
    </Hd>

    <Paper x={930} y={44} w={940} h={880} rot={2.2} pad="26px 54px">
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 30, whiteSpace: 'nowrap', marginTop: -22 }}>
        <span style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 400, lineHeight: 1.02, color: C.red }}>7</span>
        <span style={{ fontFamily: FONT.head, fontSize: 196, lineHeight: 1.2, color: C.ink }}>తేదీలు</span>
      </div>
      <div style={{ display: 'flex', gap: 56, marginTop: -8 }}>
        {DATES.map(([y, ds]) => (
          <div key={y} style={{ flex: 1 }}>
            <div style={{ fontFamily: FONT.ui, fontWeight: 800, fontSize: 84, lineHeight: 1.15, color: C.red, borderBottom: `5px solid ${C.red}`, marginBottom: 10 }}>{y}</div>
            {ds.map((d) => (
              <div key={d} style={{ height: 68, borderBottom: `2px solid ${C.line}`, display: 'flex', alignItems: 'center' }}>
                <span style={{ fontFamily: FONT.body, fontWeight: 900, fontSize: 48, lineHeight: 1.3, color: C.ink, background: 'rgba(255,200,60,0.75)', padding: '0 12px', borderRadius: 5, whiteSpace: 'nowrap' }}>{d}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </Paper>
  </AbsoluteFill>
);
