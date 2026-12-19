// Entry Remotion (Studio & render MP4). Halaman kelas.html memakai komponen yang sama lewat @remotion/player.
import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Inter';
import {ANIMS} from './anim/anims';

// Inter = font slide SPI. Saat render MP4 font diunduh dari Google Fonts.
loadFont('normal', {weights: ['400', '600', '700', '800'], subsets: ['latin']});

const Root: React.FC = () => (
  <>
    {ANIMS.map((a) => (
      <Composition
        key={a.id}
        id={a.id}
        component={a.component}
        durationInFrames={a.durationInFrames}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={a.id === 'flowchart' ? {embedded: false, score: 74} : {embedded: false}}
      />
    ))}
  </>
);

registerRoot(Root);
