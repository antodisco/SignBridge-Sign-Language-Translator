import React, { useEffect, useMemo, useRef, useState } from 'react';

interface SignAnimationProps {
  word: string;
  size?: 'small' | 'medium' | 'large';
  showInstruction?: boolean;
  instructions?: SignInstruction[];
  currentStep?: number;
  speed?: number;
}

interface SignInstruction {
  step: number;
  instruction: string;
  duration: number;
  handShape: string;
  movement: string;
  timing: string;
}

export const SignAnimation: React.FC<SignAnimationProps> = ({ 
  word, 
  size = 'medium', 
  showInstruction = false,
  instructions = [],
  currentStep = 0,
  speed = 1
}) => {
  // Interpolated pose state for instruction-driven animations
  const [displayPose, setDisplayPose] = useState<any | null>(null);
  const prevPoseRef = useRef<any | null>(null);
  const nextPoseRef = useRef<any | null>(null);
  const transitionStartRef = useRef<number>(0);
  const transitionDurationRef = useRef<number>(600); // ms, will be set per step
  const rafRef = useRef<number | null>(null);

  const getSignData = (word: string) => {
    const signData: Record<string, { 
      emoji: string; 
      instruction: string; 
      animation: string;
      handShape: string;
      movement: string;
      phases: string[];
    }> = {
      'hello': {
        emoji: '👋',
        instruction: 'Raise your dominant hand to your forehead, then move it forward in a small arc while opening your fingers',
        animation: 'animate-sign-wave',
        handShape: 'Open hand, fingers together',
        movement: 'From forehead forward in an arc',
        phases: ['🤚', '👋', '✋', '👋']
      },
      'goodbye': {
        emoji: '👋',
        instruction: 'Hold your hand up with palm facing out, then wave side to side',
        animation: 'animate-sign-wave',
        handShape: 'Open hand, palm out',
        movement: 'Side to side waving motion',
        phases: ['✋', '👋', '🤚', '👋']
      },
      'thank': {
        emoji: '🙏',
        instruction: 'Touch your chin with your fingertips, then move your hand forward toward the person',
        animation: 'animate-sign-pulse',
        handShape: 'Flat hand, fingertips touching chin',
        movement: 'Forward from chin',
        phases: ['🤲', '👐', '🙏', '👐']
      },
      'you': {
        emoji: '👉',
        instruction: 'Point directly at the person with your index finger',
        animation: 'animate-sign-bounce',
        handShape: 'Index finger extended',
        movement: 'Point directly forward',
        phases: ['☝️', '👉', '👆', '👉']
      },
      'please': {
        emoji: '🙏',
        instruction: 'Place your flat hand on your chest and move it in a circular motion',
        animation: 'animate-sign-pulse',
        handShape: 'Flat hand on chest',
        movement: 'Circular motion on chest',
        phases: ['🤲', '👐', '🙏', '👐']
      },
      'sorry': {
        emoji: '😔',
        instruction: 'Make a fist and rub it in a circular motion on your chest',
        animation: 'animate-sign-pulse',
        handShape: 'Closed fist',
        movement: 'Circular rubbing on chest',
        phases: ['✊', '👊', '✊', '👊']
      },
      'water': {
        emoji: '💧',
        instruction: 'Make a "W" with three fingers and tap it against your chin twice',
        animation: 'animate-sign-bounce',
        handShape: 'W handshape (three fingers)',
        movement: 'Tap chin twice',
        phases: ['🤟', '✌️', '🤟', '✌️']
      },
      'help': {
        emoji: '🆘',
        instruction: 'Place your flat hand under your other fist and lift both hands up',
        animation: 'animate-sign-bounce',
        handShape: 'Fist on flat hand',
        movement: 'Lift both hands upward',
        phases: ['✊', '🤲', '🙌', '👐']
      },
      'family': {
        emoji: '👨‍👩‍👧‍👦',
        instruction: 'Make "F" handshapes with both hands and move them in a circle',
        animation: 'animate-sign-pulse',
        handShape: 'F handshape (thumb and index touching)',
        movement: 'Circular motion with both hands',
        phases: ['👌', '🤏', '👌', '🤏']
      },
      'love': {
        emoji: '❤️',
        instruction: 'Cross your arms over your chest and hug yourself',
        animation: 'animate-sign-pulse',
        handShape: 'Flat hands',
        movement: 'Cross arms over chest',
        phases: ['🤗', '🫂', '🤗', '🫂']
      },
      'understand': {
        emoji: '🧠',
        instruction: 'Point your index finger to your forehead, then flick it upward',
        animation: 'animate-sign-bounce',
        handShape: 'Index finger extended',
        movement: 'From forehead upward flick',
        phases: ['☝️', '👆', '☝️', '👆']
      },
      // Emotions and common words (avoid falling back to fingerspelling)
      'happy': {
        emoji: '😊',
        instruction: 'Place both open hands near chest and brush upward twice with a cheerful motion',
        animation: 'animate-sign-pulse',
        handShape: 'Open hands, palms in',
        movement: 'Upward brushing motion on chest',
        phases: ['🙂', '😊', '😄', '😊']
      },
      'sad': {
        emoji: '😞',
        instruction: 'Open hands move down from face/chest with a drooping posture',
        animation: 'animate-sign-bounce',
        handShape: 'Open hands',
        movement: 'Hands move downward slowly',
        phases: ['🙁', '😞', '☹️', '😞']
      },
      'angry': {
        emoji: '😠',
        instruction: 'Bent claw hands move upward from stomach area showing tension',
        animation: 'animate-sign-pulse',
        handShape: 'Claw hands',
        movement: 'Upward sharp motion',
        phases: ['😡', '😠', '😡', '😠']
      },
      'yes': {
        emoji: '👍',
        instruction: 'Make a fist and nod it up and down like saying yes',
        animation: 'animate-sign-bounce',
        handShape: 'Fist',
        movement: 'Vertical nodding motion',
        phases: ['✊', '👍', '✊', '👍']
      },
      'no': {
        emoji: '👎',
        instruction: 'Index and middle finger tap the thumb twice (or head shake)',
        animation: 'animate-sign-bounce',
        handShape: 'Index and middle extended',
        movement: 'Two quick taps',
        phases: ['✌️', '👎', '✌️', '👎']
      },
      // Sentence helper words
      'i': {
        emoji: '🫶',
        instruction: 'Point to your chest with your index finger',
        animation: 'animate-sign-bounce',
        handShape: 'Index finger',
        movement: 'Point to chest',
        phases: ['☝️', '🫶', '☝️', '🫶']
      },
      'am': {
        emoji: '➖',
        instruction: 'Linking verb often omitted; hold neutral or point to chest',
        animation: 'animate-sign-pulse',
        handShape: 'Neutral',
        movement: 'Neutral hold',
        phases: ['✋', '🤚', '✋', '🤚']
      },
      'how': {
        emoji: '❓',
        instruction: 'Curved hands rotate toward each other, then outward',
        animation: 'animate-sign-bounce',
        handShape: 'Bent hands',
        movement: 'Rotate near chest',
        phases: ['🤲', '👐', '🤲', '👐']
      },
      'are': {
        emoji: '➖',
        instruction: 'Often omitted; point to person for "you are"',
        animation: 'animate-sign-pulse',
        handShape: 'Neutral',
        movement: 'Neutral hold',
        phases: ['✋', '🤚', '✋', '🤚']
      },
      // Daily-use words (basic approximations for learner-friendly visuals)
      'eat': {
        emoji: '🍽️',
        instruction: 'Flat hand brings food to the mouth repeatedly',
        animation: 'animate-sign-pulse',
        handShape: 'Flat/O-hand near mouth',
        movement: 'Hand to mouth motion',
        phases: ['🤌', '👄', '🤌', '👄']
      },
      'drink': {
        emoji: '🥤',
        instruction: 'C-hand tilts as if drinking from a cup',
        animation: 'animate-sign-bounce',
        handShape: 'C-hand',
        movement: 'Tilt near mouth',
        phases: ['🥤', '🧃', '🥤', '🧃']
      },
      'tired': {
        emoji: '🥱',
        instruction: 'Hands on chest droop downward showing exhaustion',
        animation: 'animate-sign-bounce',
        handShape: 'Open hands',
        movement: 'Hands sink down',
        phases: ['😪', '🥱', '😪', '🥱']
      },
      'surprised': {
        emoji: '😮',
        instruction: 'Hands open near face with sudden upward motion',
        animation: 'animate-sign-pulse',
        handShape: 'Open hands',
        movement: 'Sudden open near face',
        phases: ['😯', '😮', '😯', '😮']
      },
      // Additional common/question words
      'bathroom': {
        emoji: '🚻',
        instruction: 'T-handshape shakes near dominant side (like letter T)',
        animation: 'animate-sign-bounce',
        handShape: 'T-handshape (thumb between index and middle)',
        movement: 'Small shake side-to-side',
        phases: ['🚻', '🚹', '🚻', '🚺']
      },
      'where': {
        emoji: '❓',
        instruction: 'Index finger wiggles side to side (searching gesture)',
        animation: 'animate-sign-bounce',
        handShape: 'Index finger extended',
        movement: 'Small side-to-side wiggle',
        phases: ['☝️', '👉', '☝️', '👉']
      },
      'who': {
        emoji: '🧑‍🦰',
        instruction: 'Index finger draws a small circle near mouth with bent finger motion',
        animation: 'animate-sign-pulse',
        handShape: 'Bent index near chin/mouth',
        movement: 'Small circular motion',
        phases: ['☝️', '🫢', '☝️', '🫢']
      },
      'what': {
        emoji: '❓',
        instruction: 'Both open hands face up and move slightly side to side',
        animation: 'animate-sign-bounce',
        handShape: 'Open hands, palms up',
        movement: 'Gentle side motion palms up',
        phases: ['🤲', '👐', '🤲', '👐']
      }
    };

    return signData[word.toLowerCase()] || {
      emoji: '✋',
      instruction: 'Place your hand in a neutral position with palm facing forward',
      animation: 'animate-sign-pulse',
      handShape: 'Open hand',
      movement: 'Neutral position',
      phases: ['✋', '🤚', '✋', '🤚']
    };
  };

  const signData = getSignData(word);

  // Detailed SVG stickman with joints, hands, and facial expression
  const Stickman: React.FC<{ step: number }> = ({ step }) => {
    const lowerWord = (word || '').toLowerCase();
    const current = instructions[step];
    const movementHint = (current?.movement || '').toLowerCase();

    const pose = useMemo(() => {
      // Map instruction-driven step to simple joint positions
      // Base body coordinates
      const head = { cx: 50, cy: 18, r: 8 };
      const neck = { x1: 50, y1: 26, x2: 50, y2: 30 };
      const body = { x1: 50, y1: 30, x2: 50, y2: 62 };
      const hip = { x: 50, y: 60 };

      // Arms default (with elbows)
      let leftShoulder = { x: 46, y: 34 };
      let rightShoulder = { x: 54, y: 34 };
      let leftElbow = { x: 40, y: 44 };
      let rightElbow = { x: 60, y: 44 };
      let leftHand = { x: 35, y: 52 };
      let rightHand = { x: 65, y: 52 };

      // Legs default
      let leftKnee = { x: 44, y: 72 };
      let rightKnee = { x: 56, y: 72 };
      let leftFoot = { x: 40, y: 86 };
      let rightFoot = { x: 60, y: 86 };

      // If we have an interpolated displayPose, prefer drawing that for accuracy
      if (displayPose) {
        return displayPose;
      }

      // Determine pose type by word and instruction movement keywords (fallback)
      const phase = step % 4;
      const isHappy = lowerWord.includes('happy') || movementHint.includes('brush');
      const isSad = lowerWord.includes('sad') || movementHint.includes('down');
      const isAngry = lowerWord.includes('angry') || movementHint.includes('claw');
      const isYes = lowerWord === 'yes' || movementHint.includes('nod');
      const isNo = lowerWord === 'no' || movementHint.includes('tap');
      const isEat = lowerWord.includes('eat') || movementHint.includes('mouth');
      const isDrink = lowerWord.includes('drink') || movementHint.includes('tilt');
    const isSurprised = lowerWord.includes('surprised') || movementHint.includes('sudden');
      const isTired = lowerWord.includes('tired') || movementHint.includes('sink');
    const isBathroom = lowerWord.includes('bathroom') || movementHint.includes('shake');
    const isWhere = lowerWord.includes('where') || movementHint.includes('wiggle');
    const isWho = lowerWord.includes('who') || movementHint.includes('circle');
    const isWhat = lowerWord.includes('what') || movementHint.includes('palms up');

      if (isHappy) {
        // Two-handed chest brushing upward
        const yOffset = phase % 2 === 0 ? -2 : 0;
        leftElbow = { x: 44, y: 40 + yOffset };
        rightElbow = { x: 56, y: 40 + yOffset };
        leftHand = { x: 44, y: 36 + yOffset };
        rightHand = { x: 56, y: 36 + yOffset };
      } else if (isSad) {
        // Two hands droop down from chest
        const yOffset = phase % 2 === 0 ? 4 : 6;
        leftElbow = { x: 44, y: 46 + yOffset };
        rightElbow = { x: 56, y: 46 + yOffset };
        leftHand = { x: 42, y: 56 + yOffset };
        rightHand = { x: 58, y: 56 + yOffset };
      } else if (isAngry) {
        // Claw hands rising sharply
        const yOffset = phase % 2 === 0 ? -2 : 0;
        leftElbow = { x: 46, y: 38 + yOffset };
        rightElbow = { x: 54, y: 38 + yOffset };
        leftHand = { x: 46, y: 32 + yOffset };
        rightHand = { x: 54, y: 32 + yOffset };
      } else if (isYes) {
        // Fist nod up/down
        const yOffset = phase % 2 === 0 ? -4 : 0;
        rightElbow = { x: 60, y: 40 + yOffset };
        rightHand = { x: 65, y: 48 + yOffset };
      } else if (isNo) {
        // Two-finger tap near thumb
        const xOffset = phase % 2 === 0 ? 2 : -2;
        rightElbow = { x: 60, y: 44 };
        rightHand = { x: 65 + xOffset, y: 48 };
      } else if (isEat) {
        // Hand to mouth motion
        const t = phase % 2 === 0 ? 0 : 1;
        rightElbow = { x: 56, y: 36 + 6 * (1 - t) };
        rightHand = { x: 54, y: 26 + 10 * (1 - t) };
      } else if (isDrink) {
        // Tilt near mouth
        const yOffset = phase % 2 === 0 ? -2 : 0;
        rightElbow = { x: 56, y: 36 + yOffset };
        rightHand = { x: 54, y: 28 + yOffset };
      } else if (isSurprised) {
        // Both hands pop up near face
        const yOffset = phase % 2 === 0 ? -4 : -2;
        leftElbow = { x: 46, y: 34 + yOffset };
        rightElbow = { x: 54, y: 34 + yOffset };
        leftHand = { x: 44, y: 26 + yOffset };
        rightHand = { x: 56, y: 26 + yOffset };
      } else if (isTired) {
        // Hands sink down
        const yOffset = phase % 2 === 0 ? 6 : 8;
        leftElbow = { x: 44, y: 46 + yOffset };
        rightElbow = { x: 56, y: 46 + yOffset };
        leftHand = { x: 42, y: 58 + yOffset };
        rightHand = { x: 58, y: 58 + yOffset };
      } else if (isBathroom) {
        // T-handshake wiggle on dominant hand
        const xOffset = phase % 2 === 0 ? 2 : -2;
        rightElbow = { x: 58, y: 40 };
        rightHand = { x: 62 + xOffset, y: 44 };
      } else if (isWhere) {
        // Index wiggle with slight head tilt implied via hand near face
        const xOffset = phase % 2 === 0 ? -2 : 2;
        rightElbow = { x: 56, y: 36 };
        rightHand = { x: 60 + xOffset, y: 30 };
      } else if (isWho) {
        // Small circular motion near mouth
        const t = phase % 2 === 0 ? 0 : 1;
        rightElbow = { x: 54, y: 34 };
        rightHand = { x: 50 + 2 * Math.cos(t * Math.PI * 2), y: 26 + 2 * Math.sin(t * Math.PI * 2) };
      } else if (isWhat) {
        // Palms up side-to-side
        const xOffset = phase % 2 === 0 ? -3 : 3;
        leftElbow = { x: 44 + xOffset, y: 44 };
        rightElbow = { x: 56 + xOffset, y: 44 };
        leftHand = { x: 40 + xOffset, y: 50 };
        rightHand = { x: 60 + xOffset, y: 50 };
      } else {
        // Fallback: waving/pointing like before
        if (phase === 0) {
          rightElbow = { x: 64, y: 30 };
          rightHand = { x: 75, y: 22 };
        } else if (phase === 1) {
          rightElbow = { x: 66, y: 34 };
          rightHand = { x: 74, y: 28 };
        } else if (phase === 2) {
          rightElbow = { x: 62, y: 36 };
          rightHand = { x: 78, y: 36 };
        } else {
          rightElbow = { x: 60, y: 44 };
          rightHand = { x: 65, y: 52 };
        }
      }

      return { head, neck, body, leftShoulder, rightShoulder, leftElbow, rightElbow, leftHand, rightHand, leftKnee, rightKnee, leftFoot, rightFoot, hip };
    }, [step, lowerWord, movementHint]);

    return (
      <svg width="220" height="220" viewBox="0 0 100 100" role="img" aria-label={`Stickman pose step ${step}`}>
        {/* Head */}
        <circle cx={pose.head.cx} cy={pose.head.cy} r={pose.head.r} stroke="#1f2937" strokeWidth="2" fill="white" />
        {/* Eyes */}
        <circle cx={pose.head.cx - 2.5} cy={pose.head.cy - 1.5} r={0.8} fill="#1f2937" />
        <circle cx={pose.head.cx + 2.5} cy={pose.head.cy - 1.5} r={0.8} fill="#1f2937" />
        {/* Eyebrows based on instruction/word */}
        {(() => {
          const w = lowerWord;
          const hint = movementHint;
          const raise = hint.includes('raise eyebrow') || hint.includes('raise eyebrows') || w.includes('surprised') || w.includes('where') || w.includes('who') || w.includes('what');
          const furrow = hint.includes('furrow') || hint.includes('frown') || w.includes('angry') || w.includes('sad');
          const neutralY = pose.head.cy - 3.8;
          const y = raise ? neutralY - 1.5 : furrow ? neutralY + 1 : neutralY;
          const tilt = furrow ? 0.8 : 0; // slight inward tilt on furrow
          return (
            <g>
              <line x1={pose.head.cx - 4} y1={y + tilt} x2={pose.head.cx - 1.5} y2={y} stroke="#1f2937" strokeWidth="0.8" strokeLinecap="round" />
              <line x1={pose.head.cx + 1.5} y1={y} x2={pose.head.cx + 4} y2={y + tilt} stroke="#1f2937" strokeWidth="0.8" strokeLinecap="round" />
          </g>
          );
        })()}
        {/* Mouth: smile/frown based on common emotions */}
        <path
          d={(() => {
            const w = word.toLowerCase();
            if (w.includes('happy') || w.includes('love')) return `M ${pose.head.cx - 3} ${pose.head.cy + 2} Q ${pose.head.cx} ${pose.head.cy + 5} ${pose.head.cx + 3} ${pose.head.cy + 2}`;
            if (w.includes('sad') || w.includes('angry')) return `M ${pose.head.cx - 3} ${pose.head.cy + 4} Q ${pose.head.cx} ${pose.head.cy + 1} ${pose.head.cx + 3} ${pose.head.cy + 4}`;
            return `M ${pose.head.cx - 2} ${pose.head.cy + 3} L ${pose.head.cx + 2} ${pose.head.cy + 3}`;
          })()}
          stroke="#1f2937"
          strokeWidth="1.2"
          fill="none"
        />
        {/* Neck and body */}
        <line x1={pose.neck.x1} y1={pose.neck.y1} x2={pose.neck.x2} y2={pose.neck.y2} stroke="#1f2937" strokeWidth="2" />
        <line x1={pose.body.x1} y1={pose.body.y1} x2={pose.body.x2} y2={pose.body.y2} stroke="#1f2937" strokeWidth="2.5" />
        {/* Shoulders */}
        <line x1={pose.leftShoulder.x} y1={pose.leftShoulder.y} x2={pose.rightShoulder.x} y2={pose.rightShoulder.y} stroke="#1f2937" strokeWidth="2" />
        {/* Arms with elbows */}
        <line x1={pose.leftShoulder.x} y1={pose.leftShoulder.y} x2={pose.leftElbow.x} y2={pose.leftElbow.y} stroke="#1f2937" strokeWidth="2" />
        <line x1={pose.leftElbow.x} y1={pose.leftElbow.y} x2={pose.leftHand.x} y2={pose.leftHand.y} stroke="#1f2937" strokeWidth="2" />
        <line x1={pose.rightShoulder.x} y1={pose.rightShoulder.y} x2={pose.rightElbow.x} y2={pose.rightElbow.y} stroke="#1f2937" strokeWidth="2" />
        <line x1={pose.rightElbow.x} y1={pose.rightElbow.y} x2={pose.rightHand.x} y2={pose.rightHand.y} stroke="#1f2937" strokeWidth="2" />
        {/* Hands */}
        <circle cx={pose.leftHand.x} cy={pose.leftHand.y} r={1.5} fill="#1f2937" />
        <circle cx={pose.rightHand.x} cy={pose.rightHand.y} r={1.5} fill="#1f2937" />
        {/* Legs */}
        <line x1={pose.hip.x} y1={pose.hip.y} x2={pose.leftKnee.x} y2={pose.leftKnee.y} stroke="#1f2937" strokeWidth="2" />
        <line x1={pose.leftKnee.x} y1={pose.leftKnee.y} x2={pose.leftFoot.x} y2={pose.leftFoot.y} stroke="#1f2937" strokeWidth="2" />
        <line x1={pose.hip.x} y1={pose.hip.y} x2={pose.rightKnee.x} y2={pose.rightKnee.y} stroke="#1f2937" strokeWidth="2" />
        <line x1={pose.rightKnee.x} y1={pose.rightKnee.y} x2={pose.rightFoot.x} y2={pose.rightFoot.y} stroke="#1f2937" strokeWidth="2" />
      </svg>
    );
  };
  
  const sizeClasses = {
    small: 'text-4xl',
    medium: 'text-6xl',
    large: 'text-8xl'
  };

  // Helpers for interpolation
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const lerpPoint = (p1: any, p2: any, t: number) => ({ x: lerp(p1.x, p2.x, t), y: lerp(p1.y, p2.y, t) });

  // Pose model type helpers
  const makeNeutralPose = () => {
    const head = { cx: 50, cy: 18, r: 8 };
    const neck = { x1: 50, y1: 26, x2: 50, y2: 30 };
    const body = { x1: 50, y1: 30, x2: 50, y2: 62 };
    const hip = { x: 50, y: 60 };
    const leftShoulder = { x: 46, y: 34 };
    const rightShoulder = { x: 54, y: 34 };
    const leftElbow = { x: 40, y: 44 };
    const rightElbow = { x: 60, y: 44 };
    const leftHand = { x: 35, y: 52 };
    const rightHand = { x: 65, y: 52 };
    const leftKnee = { x: 44, y: 72 };
    const rightKnee = { x: 56, y: 72 };
    const leftFoot = { x: 40, y: 86 };
    const rightFoot = { x: 60, y: 86 };
    return { head, neck, body, leftShoulder, rightShoulder, leftElbow, rightElbow, leftHand, rightHand, leftKnee, rightKnee, leftFoot, rightFoot, hip };
  };

  // Build a target pose from the current instruction by parsing keywords
  const buildPoseFromInstruction = (base: any, w: string, inst?: SignInstruction) => {
    const lowerWord = (w || '').toLowerCase();
    const movementText = (inst?.movement || inst?.instruction || '').toLowerCase();
    const pose = JSON.parse(JSON.stringify(base));

    const bendElbow = (side: 'left' | 'right', intensity: number) => {
      const shoulder = side === 'left' ? pose.leftShoulder : pose.rightShoulder;
      const hand = side === 'left' ? pose.leftHand : pose.rightHand;
      const elbow = side === 'left' ? pose.leftElbow : pose.rightElbow;
      const mid = { x: (shoulder.x + hand.x) / 2, y: (shoulder.y + hand.y) / 2 };
      const toward = { x: mid.x, y: mid.y - intensity };
      elbow.x = lerp(elbow.x, toward.x, 0.8);
      elbow.y = lerp(elbow.y, toward.y, 0.8);
    };

    const moveHand = (side: 'left' | 'right', dx: number, dy: number) => {
      const elbow = side === 'left' ? pose.leftElbow : pose.rightElbow;
      const hand = side === 'left' ? pose.leftHand : pose.rightHand;
      elbow.x += dx * 0.6; elbow.y += dy * 0.6;
      hand.x += dx; hand.y += dy;
    };

    const placeHand = (side: 'left' | 'right', x: number, y: number) => {
      const shoulder = side === 'left' ? pose.leftShoulder : pose.rightShoulder;
      const elbow = side === 'left' ? pose.leftElbow : pose.rightElbow;
      const hand = side === 'left' ? pose.leftHand : pose.rightHand;
      hand.x = x; hand.y = y;
      elbow.x = (shoulder.x + x) / 2; elbow.y = (shoulder.y + y) / 2;
    };

    const placeBothSymmetric = (centerX: number, y: number, offsetX: number) => {
      placeHand('left', centerX - offsetX, y);
      placeHand('right', centerX + offsetX, y);
      bendElbow('left', 4);
      bendElbow('right', 4);
    };

    // Body landmarks (relative to our 100x100 viewBox and head/body geometry)
    const landmarks = {
      forehead: { x: base.head.cx, y: base.head.cy - 2 },
      templeLeft: { x: base.head.cx - 6, y: base.head.cy - 1 },
      templeRight: { x: base.head.cx + 6, y: base.head.cy - 1 },
      chin: { x: base.head.cx, y: base.head.cy + 6 },
      mouth: { x: base.head.cx, y: base.head.cy + 4 },
      chestCenter: { x: 50, y: 36 },
      shoulderLeft: { x: base.leftShoulder.x, y: base.leftShoulder.y },
      shoulderRight: { x: base.rightShoulder.x, y: base.rightShoulder.y },
      stomach: { x: 50, y: 48 },
    } as const;

    const placeHandToLandmark = (side: 'left' | 'right', name: keyof typeof landmarks) => {
      const p = landmarks[name];
      placeHand(side, p.x, p.y);
    };

    // Keyword rules
    const toForehead = movementText.includes('forehead') || movementText.includes('brow');
    const toChin = movementText.includes('chin');
    const toMouth = movementText.includes('mouth') || lowerWord.includes('eat') || lowerWord.includes('drink') || lowerWord.includes('who');
    const toTemple = movementText.includes('temple');
    const toChest = movementText.includes('chest') || lowerWord.includes('happy') || lowerWord.includes('tired');
    const toShoulder = movementText.includes('shoulder');
    const toStomach = movementText.includes('stomach') || movementText.includes('belly');
    const upward = movementText.includes('up') || movementText.includes('raise') || lowerWord.includes('happy');
    const downward = movementText.includes('down') || movementText.includes('lower') || lowerWord.includes('sad') || lowerWord.includes('tired');
    const forward = movementText.includes('forward') || movementText.includes('point') || lowerWord.includes('you');
    const circle = movementText.includes('circle') || lowerWord.includes('who');
    const wiggle = movementText.includes('wiggle') || lowerWord.includes('where');
    const shake = movementText.includes('shake') || lowerWord.includes('bathroom');
    const tap = movementText.includes('tap') || lowerWord.includes('no');
    const nod = movementText.includes('nod') || lowerWord.includes('yes');
    const claw = movementText.includes('claw') || lowerWord.includes('angry');

    // Hand side detection
    const mentionsBoth = movementText.includes('both') || movementText.includes('hands') || movementText.includes('two hands');
    const mentionsLeft = movementText.includes('left');
    const mentionsRight = movementText.includes('right');
    const applySides: ('left' | 'right')[] = mentionsBoth ? ['left', 'right'] : (mentionsLeft ? ['left'] : (mentionsRight ? ['right'] : ['right']));

    // Start from neutral
    // Dominant right-hand default target adjustments based on keywords
    if (toForehead) {
      if (mentionsBoth) {
        // Align to temples for clearer separation near forehead
        placeHand('left', landmarks.templeLeft.x, landmarks.templeLeft.y);
        placeHand('right', landmarks.templeRight.x, landmarks.templeRight.y);
        bendElbow('left', 6); bendElbow('right', 6);
      } else {
        applySides.forEach(s => { placeHandToLandmark(s, 'forehead'); bendElbow(s, 6); });
      }
    }
    if (toTemple) {
      applySides.forEach(s => { placeHand(s, s === 'left' ? landmarks.templeLeft.x : landmarks.templeRight.x, landmarks.templeLeft.y); bendElbow(s, 6); });
    }
    if (toChin) {
      if (mentionsBoth) {
        placeBothSymmetric(landmarks.chin.x, landmarks.chin.y, 4);
      } else {
        applySides.forEach(s => { placeHandToLandmark(s, 'chin'); bendElbow(s, 6); });
      }
    }
    if (toMouth) {
      if (mentionsBoth) {
        placeBothSymmetric(landmarks.mouth.x, landmarks.mouth.y, 3);
      } else {
        applySides.forEach(s => { placeHandToLandmark(s, 'mouth'); bendElbow(s, 6); });
      }
    }
    if (toChest) {
      if (mentionsBoth) {
        placeBothSymmetric(landmarks.chestCenter.x, landmarks.chestCenter.y, 6);
      } else {
        applySides.forEach(s => { placeHand(s, landmarks.chestCenter.x + (s === 'left' ? -6 : 6), landmarks.chestCenter.y); bendElbow(s, 4); });
      }
    }
    if (toShoulder) {
      applySides.forEach(s => { placeHand(s, s === 'left' ? landmarks.shoulderLeft.x : landmarks.shoulderRight.x, landmarks.shoulderLeft.y); bendElbow(s, 3); });
    }
    if (toStomach) {
      applySides.forEach(s => { placeHandToLandmark(s, 'stomach'); bendElbow(s, 2); });
    }
    if (upward) {
      if (mentionsBoth) { moveHand('left', 0, -6); moveHand('right', 0, -6); } else { applySides.forEach(s => moveHand(s, 0, -6)); }
    }
    if (downward) {
      if (mentionsBoth) { moveHand('left', 0, 6); moveHand('right', 0, 6); } else { applySides.forEach(s => moveHand(s, 0, 6)); }
    }
    if (forward) {
      if (mentionsBoth) {
        moveHand('left', -10, 0); moveHand('right', 10, 0);
        bendElbow('left', 2); bendElbow('right', 2);
      } else {
        applySides.forEach(s => { moveHand(s, s === 'left' ? -10 : 10, 0); bendElbow(s, 2); });
      }
    }
    if (circle) {
      // small circle near mouth
      applySides.forEach(s => { placeHand(s, 52, 26); bendElbow(s, 6); });
    }
    if (wiggle) {
      if (mentionsBoth) {
        placeBothSymmetric(58, 30, 3);
      } else {
        applySides.forEach(s => { placeHand(s, 58, 30); });
      }
    }
    if (shake) {
      if (mentionsBoth) {
        placeBothSymmetric(62, 44, 4);
      } else {
        applySides.forEach(s => { placeHand(s, 62, 44); bendElbow(s, 2); });
      }
    }
    if (tap) {
      if (mentionsBoth) {
        placeBothSymmetric(64, 48, 2);
      } else {
        applySides.forEach(s => { placeHand(s, 64, 48); bendElbow(s, 2); });
      }
    }
    if (nod) {
      applySides.forEach(s => { moveHand(s, 0, -4); bendElbow(s, 3); });
    }
    if (claw) {
      placeHand('left', 46, 32);
      placeHand('right', 54, 32);
      bendElbow('left', 3);
      bendElbow('right', 3);
    }

    // Two-handed words
    if (lowerWord.includes('what')) {
      placeHand('left', 42, 50);
      placeHand('right', 58, 50);
    }

    return pose;
  };

  // On step change, compute target pose and animate from previous pose to next pose
  useEffect(() => {
    const base = makeNeutralPose();
    const target = buildPoseFromInstruction(base, word, instructions[currentStep]);
    const now = performance.now();
    const prev = displayPose || base;
    prevPoseRef.current = prev;
    nextPoseRef.current = target;
    transitionStartRef.current = now;
    const stepDurationSec = instructions[currentStep]?.duration ?? 0.6; // seconds
    const durationMs = Math.max(250, (stepDurationSec * 1000) / (speed || 1));
    transitionDurationRef.current = durationMs;

    const easeInOut = (t: number) => 0.5 * (1 - Math.cos(Math.PI * t));

    const tick = (time: number) => {
      const start = transitionStartRef.current;
      const dur = transitionDurationRef.current;
      const rawT = Math.min(1, (time - start) / dur);
      const t = easeInOut(rawT);

      const from = prevPoseRef.current || base;
      const to = nextPoseRef.current || target;

      const blend = (f: any, n: any) => ({
        head: { ...f.head },
        neck: { x1: lerp(f.neck.x1, n.neck.x1, t), y1: lerp(f.neck.y1, n.neck.y1, t), x2: lerp(f.neck.x2, n.neck.x2, t), y2: lerp(f.neck.y2, n.neck.y2, t) },
        body: { x1: lerp(f.body.x1, n.body.x1, t), y1: lerp(f.body.y1, n.body.y1, t), x2: lerp(f.body.x2, n.body.x2, t), y2: lerp(f.body.y2, n.body.y2, t) },
        hip: { x: lerp(f.hip.x, n.hip.x, t), y: lerp(f.hip.y, n.hip.y, t) },
        leftShoulder: lerpPoint(f.leftShoulder, n.leftShoulder, t),
        rightShoulder: lerpPoint(f.rightShoulder, n.rightShoulder, t),
        leftElbow: lerpPoint(f.leftElbow, n.leftElbow, t),
        rightElbow: lerpPoint(f.rightElbow, n.rightElbow, t),
        leftHand: lerpPoint(f.leftHand, n.leftHand, t),
        rightHand: lerpPoint(f.rightHand, n.rightHand, t),
        leftKnee: lerpPoint(f.leftKnee, n.leftKnee, t),
        rightKnee: lerpPoint(f.rightKnee, n.rightKnee, t),
        leftFoot: lerpPoint(f.leftFoot, n.leftFoot, t),
        rightFoot: lerpPoint(f.rightFoot, n.rightFoot, t),
      });

      setDisplayPose(blend(from, to));
      if (rawT < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        // Hold the final pose with subtle idle motion
        setDisplayPose(nextPoseRef.current);
      }
    };

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [currentStep, instructions, word, speed]);

  const currentInstruction = instructions[currentStep];

  return (
    <div className="text-center">
      {/* Main Animation */}
      <div className={`mb-4 transition-all duration-300`}>
        <Stickman step={currentStep} />
      </div>
      
      {/* Word Label */}
      <div className="text-lg font-bold text-gray-700 mb-2">
        {word.toUpperCase()}
      </div>
      
      {/* Current Step Indicator */}
      {currentInstruction && showInstruction && (
        <div className="mt-4 p-4 bg-white rounded-lg border border-blue-200 max-w-sm mx-auto">
          <div className="text-xs font-semibold text-blue-800 mb-2">
            Step {currentInstruction.step}: {currentInstruction.timing}
          </div>
          <div className="text-sm text-blue-700 mb-3">
            {currentInstruction.instruction}
          </div>
          
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="font-semibold text-gray-700 mb-1">Hand Shape:</div>
              <div className="text-gray-600">{currentInstruction.handShape}</div>
            </div>
            <div>
              <div className="font-semibold text-gray-700 mb-1">Movement:</div>
              <div className="text-gray-600">{currentInstruction.movement}</div>
            </div>
          </div>
        </div>
      )}
      
      {/* Basic Instruction (fallback) */}
      {!currentInstruction && showInstruction && (
        <div className="mt-4 p-3 bg-blue-50 rounded-lg text-left max-w-xs mx-auto">
          <div className="text-xs font-semibold text-blue-800 mb-1">Hand Shape:</div>
          <div className="text-xs text-blue-700 mb-2">{signData.handShape}</div>
          
          <div className="text-xs font-semibold text-blue-800 mb-1">Movement:</div>
          <div className="text-xs text-blue-700 mb-2">{signData.movement}</div>
          
          <div className="text-xs font-semibold text-blue-800 mb-1">Instructions:</div>
          <div className="text-xs text-blue-700">{signData.instruction}</div>
        </div>
      )}
    </div>
  );
};