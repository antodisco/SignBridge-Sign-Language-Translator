import React from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, RotateCcw, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import { SignAnimation } from './SignAnimation';

interface TranslationResult {
  id: string;
  originalText: string;
  signLanguageText: string;
  instructions: SignInstruction[];
  timestamp: Date;
}

interface SignInstruction {
  step: number;
  instruction: string;
  duration: number;
  handShape: string;
  movement: string;
  timing: string;
}

interface TranslationDisplayProps {
  translation: TranslationResult;
  currentStep: number;
  onStepChange: (step: number) => void;
  animationSpeed: number;
  onSpeedChange: (speed: number) => void;
  isPlaying: boolean;
  onPlay: () => void;
  onPause: () => void;
  onTextToSpeech: (text: string) => void;
}

export const TranslationDisplay: React.FC<TranslationDisplayProps> = ({
  translation,
  currentStep,
  onStepChange,
  animationSpeed,
  onSpeedChange,
  isPlaying,
  onPlay,
  onPause,
  onTextToSpeech
}) => {
  const totalDuration = translation.instructions.reduce((sum, inst) => sum + inst.duration, 0);

  const handleExportPdf = () => {
    const doc = new jsPDF();
    let y = 10;
    doc.setFontSize(14);
    doc.text('SignBridge Translation', 10, y);
    y += 8;
    doc.setFontSize(11);
    doc.text(`Original: ${translation.originalText}`, 10, y); y += 6;
    doc.text(`Sign: ${translation.signLanguageText}`, 10, y); y += 8;
    doc.text('Instructions:', 10, y); y += 6;
    translation.instructions.forEach((inst) => {
      const lines = doc.splitTextToSize(`${inst.step}. ${inst.instruction}  [Hand: ${inst.handShape}] [Move: ${inst.movement}] [${inst.timing}]`, 190);
      if (y + lines.length * 6 > 280) { doc.addPage(); y = 10; }
      doc.text(lines, 10, y); y += lines.length * 6 + 2;
    });
    doc.save('translation.pdf');
  };

  return (
    <div className="p-8">
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Left Panel - Animation and Controls */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-gray-900">Sign Language Animation</h3>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleExportPdf}
                className="p-2 bg-purple-50 text-purple-600 rounded-lg hover:bg-purple-100 transition-colors"
                title="Export translation as PDF"
                aria-label="Export translation as PDF"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                onClick={() => onTextToSpeech(translation.originalText)}
                className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-colors"
                title="Play original text"
                aria-label="Play original text as audio"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => onTextToSpeech(translation.signLanguageText)}
                className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors"
                title="Play sign language text"
                aria-label="Play sign language text as audio"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          
          {/* Animation Display */}
          <div className="bg-blue-50 rounded-xl p-8 min-h-[300px] flex items-center justify-center">
            <SignAnimation 
              word={((): string => {
                const words = (translation.signLanguageText || '').split(/\s+/).filter(Boolean);
                if (words.length === 0) return 'HELLO';
                const steps = translation.instructions.length || 1;
                const stepsPerWord = Math.max(1, Math.ceil(steps / words.length));
                const index = Math.max(0, Math.min(words.length - 1, Math.floor(currentStep / stepsPerWord)));
                return words[index];
              })()} 
              size="large"
              showInstruction={true}
              instructions={translation.instructions}
              currentStep={currentStep}
              speed={animationSpeed}
            />
          </div>

          {/* Animation Controls */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h4 className="text-sm font-semibold text-gray-700 mb-4">Animation Controls</h4>
            
            {/* Playback Controls */}
            <div className="flex items-center justify-center space-x-4 mb-6">
              <button
                onClick={() => onStepChange(Math.max(0, currentStep - 1))}
                disabled={currentStep === 0}
                className="p-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="Previous step"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              
              <button
                onClick={isPlaying ? onPause : onPlay}
                className="p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                aria-label={isPlaying ? 'Pause animation' : 'Play animation sequence'}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>
              
              <button
                onClick={() => onStepChange(Math.min(translation.instructions.length - 1, currentStep + 1))}
                disabled={currentStep === translation.instructions.length - 1}
                className="p-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                aria-label="Next step"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              
              <button
                onClick={() => {
                  onStepChange(0);
                  onPlay();
                }}
                className="p-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                aria-label="Restart animation from beginning"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {/* Speed Control */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">Animation Speed</label>
                <span className="text-sm text-gray-600">{animationSpeed}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.25"
                value={animationSpeed}
                onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                aria-label="Animation speed control"
              />
              <div className="flex justify-between text-xs text-gray-500">
                <span>0.5x</span>
                <span>1x</span>
                <span>1.5x</span>
                <span>2x</span>
              </div>
            </div>

            {/* Progress Indicator */}
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                <span>Step {currentStep + 1} of {translation.instructions.length}</span>
                <span>{totalDuration.toFixed(1)}s total</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${((currentStep + 1) / translation.instructions.length) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - Instructions and Translation Details */}
        <div className="space-y-6">
          <h3 className="text-xl font-semibold text-gray-900">Step-by-Step Instructions</h3>
          
          {/* Translation Summary */}
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm font-medium text-gray-700 mb-1">Original Text:</p>
              <p className="text-base text-gray-900">{translation.originalText}</p>
            </div>
            
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-sm font-medium text-blue-700 mb-1">Sign Language Structure:</p>
              <p className="text-base text-blue-900 font-medium">{translation.signLanguageText}</p>
            </div>
          </div>

          {/* Detailed Instructions */}
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {translation.instructions.map((instruction, index) => (
              <div 
                key={index}
                className={`p-4 rounded-lg border-l-4 transition-all cursor-pointer ${
                  currentStep === index 
                    ? 'bg-blue-50 border-blue-500 shadow-sm' 
                    : 'bg-white border-gray-300 hover:bg-gray-50'
                }`}
                onClick={() => onStepChange(index)}
                role="button"
                tabIndex={0}
                aria-label={`Step ${instruction.step}: ${instruction.instruction}`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onStepChange(index);
                  }
                }}
              >
                <div className="flex items-start space-x-3">
                  <span className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold ${
                    currentStep === index 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-300 text-gray-600'
                  }`}>
                    {instruction.step}
                  </span>
                  <div className="flex-1">
                    <p className="text-gray-800 font-medium mb-2">{instruction.instruction}</p>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium text-gray-700">Hand Shape:</span>
                        <p className="text-gray-600">{instruction.handShape}</p>
                      </div>
                      <div>
                        <span className="font-medium text-gray-700">Movement:</span>
                        <p className="text-gray-600">{instruction.movement}</p>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center space-x-4 text-xs text-gray-500">
                      <span>Duration: {instruction.timing}</span>
                      {currentStep === index && (
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full font-medium">
                          Current Step
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Grammar Note */}
          <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
            <h4 className="text-sm font-semibold text-amber-800 mb-2">Sign Language Grammar</h4>
            <p className="text-sm text-amber-700">
              Sign language has its own grammar structure that may differ from spoken language word order. 
              Articles (the, a, an) and linking verbs (is, am, are) are often omitted for clarity and efficiency.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};