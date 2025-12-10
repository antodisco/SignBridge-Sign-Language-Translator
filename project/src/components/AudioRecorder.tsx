import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff } from 'lucide-react';

interface AudioRecorderProps {
  onTranscription: (transcript: string) => void;
  isRecording: boolean;
  onRecordingChange: (recording: boolean) => void;
}

export const AudioRecorder: React.FC<AudioRecorderProps> = ({
  onTranscription,
  isRecording,
  onRecordingChange
}) => {
  const [audioLevel, setAudioLevel] = useState(0);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'processing'>('idle');
  const recognitionRef = useRef<any>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    // Initialize speech recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onstart = () => {
        setRecordingState('recording');
        startTimeRef.current = Date.now();
        
        // Start duration counter
        intervalRef.current = setInterval(() => {
          const elapsed = (Date.now() - startTimeRef.current) / 1000;
          setRecordingDuration(elapsed);
          
          // Auto-stop after 30 seconds
          if (elapsed >= 30) {
            stopRecording();
          }
        }, 100);
      };

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setRecordingState('processing');
        
        setTimeout(() => {
          onTranscription(transcript);
          setRecordingState('idle');
          setRecordingDuration(0);
          onRecordingChange(false);
        }, 500);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setRecordingState('idle');
        setRecordingDuration(0);
        onRecordingChange(false);
        
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };

      recognitionRef.current.onend = () => {
        if (recordingState === 'recording') {
          const elapsed = (Date.now() - startTimeRef.current) / 1000;
          if (elapsed < 1) {
            // Too short, ignore
            setRecordingState('idle');
            setRecordingDuration(0);
            onRecordingChange(false);
          }
        }
        
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [recordingState, onTranscription, onRecordingChange]);

  // Simulate audio level for visual feedback
  useEffect(() => {
    if (recordingState === 'recording') {
      const levelInterval = setInterval(() => {
        setAudioLevel(Math.random() * 100);
      }, 100);
      
      return () => clearInterval(levelInterval);
    } else {
      setAudioLevel(0);
    }
  }, [recordingState]);

  const startRecording = () => {
    if (recognitionRef.current && recordingState === 'idle') {
      onRecordingChange(true);
      recognitionRef.current.start();
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current && recordingState === 'recording') {
      recognitionRef.current.stop();
    }
  };

  const handleMouseDown = () => {
    startRecording();
  };

  const handleMouseUp = () => {
    stopRecording();
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    startRecording();
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault();
    stopRecording();
  };

  const getButtonStyles = () => {
    switch (recordingState) {
      case 'recording':
        return 'bg-red-500 text-white shadow-lg scale-110 ring-4 ring-red-200';
      case 'processing':
        return 'bg-yellow-500 text-white shadow-lg animate-pulse';
      default:
        return 'bg-blue-50 text-blue-600 hover:bg-blue-100';
    }
  };

  const getButtonText = () => {
    switch (recordingState) {
      case 'recording':
        return 'Recording...';
      case 'processing':
        return 'Processing...';
      default:
        return 'Hold to Speak';
    }
  };

  return (
    <div className="flex flex-col items-center space-y-3">
      {/* Main Record Button */}
      <button
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        disabled={recordingState === 'processing'}
        className={`relative p-4 rounded-full transition-all duration-200 select-none ${getButtonStyles()}`}
        aria-label={getButtonText()}
        aria-pressed={recordingState === 'recording'}
      >
        {recordingState === 'recording' ? (
          <MicOff className="w-6 h-6" />
        ) : (
          <Mic className="w-6 h-6" />
        )}
        
        {/* Pulsing ring animation during recording */}
        {recordingState === 'recording' && (
          <div className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-75" />
        )}
      </button>

      {/* Status Text */}
      <div className="text-center">
        <p className={`text-sm font-medium transition-colors ${
          recordingState === 'recording' ? 'text-red-600' : 
          recordingState === 'processing' ? 'text-yellow-600' : 'text-gray-600'
        }`}>
          {getButtonText()}
        </p>
        
        {/* Recording Duration */}
        {recordingState === 'recording' && (
          <p className="text-xs text-red-500 mt-1">
            {recordingDuration.toFixed(1)}s / 30s
          </p>
        )}
      </div>

      {/* Audio Level Indicator */}
      {recordingState === 'recording' && (
        <div className="flex items-center space-x-1">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className={`w-1 bg-red-400 rounded-full transition-all duration-100 ${
                audioLevel > (i * 20) ? 'h-6' : 'h-2'
              }`}
            />
          ))}
        </div>
      )}

      {/* Instructions */}
      <div className="text-center max-w-xs">
        <p className="text-xs text-gray-500">
          {recordingState === 'idle' && 'Press and hold to record your voice'}
          {recordingState === 'recording' && 'Speak clearly, release when done'}
          {recordingState === 'processing' && 'Converting speech to text...'}
        </p>
      </div>
    </div>
  );
};