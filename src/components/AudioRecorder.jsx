import React, { useState, useRef, useEffect } from 'react';
import '../css/AudioRecorder.css';
import { FaMicrophone, FaStop, FaPlay, FaPause, FaTrash, FaDownload, FaCheck } from 'react-icons/fa';
import { MdOutlineGraphicEq } from 'react-icons/md';
import { FiVolume2 } from 'react-icons/fi';
import '../css/contact.css'
const AudioRecorder = ({ onSend, onCancel, maxDuration = 120 }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [audioURL, setAudioURL] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(80);
  const [audioLevel, setAudioLevel] = useState(0);
  const [recordingState, setRecordingState] = useState('idle'); // idle, recording, paused, recorded

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const timerRef = useRef(null);
  const audioRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const animationFrameRef = useRef(null);
  const streamRef = useRef(null);

  // Format time
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Start recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          sampleRate: 44100,
        }
      });

      streamRef.current = stream;

      // Setup audio analyser for visualizer
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      analyserRef.current = analyser;
      dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);

      // Start visualizer
      visualizeAudio();

      // Setup media recorder
      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
        mimeType = 'audio/webm;codecs=opus';
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        mimeType = 'audio/mp4';
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setAudioURL(url);
        setAudioBlob(blob);
        setRecordingState('recorded');
        
        // Stop all tracks
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
        }
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      setRecordingState('recording');
      setDuration(0);
      setIsPaused(false);

      // Start timer
      timerRef.current = setInterval(() => {
        setDuration(prev => {
          if (prev >= maxDuration) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);

    } catch (error) {
      alert('Unable to access microphone. Please allow microphone permissions.');
    }
  };

  // Pause recording
  const pauseRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      setRecordingState('paused');
      clearInterval(timerRef.current);
    }
  };

  // Resume recording
  const resumeRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      setRecordingState('recording');
      
      timerRef.current = setInterval(() => {
        setDuration(prev => {
          if (prev >= maxDuration) {
            stopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current && 
        (mediaRecorderRef.current.state === 'recording' || 
         mediaRecorderRef.current.state === 'paused')) {
      mediaRecorderRef.current.stop();
    }

    setIsRecording(false);
    setIsPaused(false);
    clearInterval(timerRef.current);
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
  };

  // Cancel recording
  const cancelRecording = () => {
    stopRecording();
    setAudioURL(null);
    setAudioBlob(null);
    setRecordingState('idle');
    setDuration(0);
    audioChunksRef.current = [];
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    
    if (audioURL) {
      URL.revokeObjectURL(audioURL);
    }
  };

  // Play audio
  const playAudio = () => {
    if (audioRef.current && audioURL) {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  // Pause audio playback
  const pauseAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  // Handle audio ended
  const handleAudioEnded = () => {
    setIsPlaying(false);
  };

  // Download audio
  const downloadAudio = () => {
    if (audioBlob) {
      const url = URL.createObjectURL(audioBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `recording-${Date.now()}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  // Send audio
  const sendAudio = () => {
    if (audioBlob && onSend) {
      onSend(audioBlob, duration);
    }
  };

  // Audio visualizer
  const visualizeAudio = () => {
    if (!analyserRef.current) return;

    const analyser = analyserRef.current;
    const dataArray = dataArrayRef.current;

    const updateVisualizer = () => {
      analyser.getByteFrequencyData(dataArray);
      
      // Calculate average volume
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      const average = sum / dataArray.length;
      const normalized = average / 128; // Normalize to 0-1
      setAudioLevel(Math.min(normalized * 100, 100));

      animationFrameRef.current = requestAnimationFrame(updateVisualizer);
    };

    updateVisualizer();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (audioURL) {
        URL.revokeObjectURL(audioURL);
      }
    };
  }, [audioURL]);

  // Render waveform bars
  const renderWaveform = () => {
    const bars = [];
    const numBars = 40;
    const barWidth = 4;
    const barGap = 2;
    const height = audioLevel;

    for (let i = 0; i < numBars; i++) {
      const randomHeight = Math.random() * height;
      const barHeight = isRecording ? Math.max(4, randomHeight) : 4;
      bars.push(
        <div
          key={i}
          className="waveform-bar"
          style={{
            height: `${barHeight}%`,
            animationDelay: `${i * 0.05}s`,
            opacity: isRecording || recordingState === 'recorded' ? 1 : 0.3,
          }}
        />
      );
    }
    return bars;
  };

  return (
    <div className="audio-recorder-container">
      <div className="audio-recorder">
        {/* Recording Status */}
        {(isRecording || recordingState === 'recorded' || recordingState === 'paused') && (
          <div className="recording-status">
            <span className={`status-dot ${isRecording ? 'recording' : recordingState === 'paused' ? 'paused' : 'recorded'}`}></span>
            <span className="status-text">
              {recordingState === 'recording' && 'Recording...'}
              {recordingState === 'paused' && 'Paused'}
              {recordingState === 'recorded' && 'Recording complete'}
            </span>
            <span className="recording-duration">{formatTime(duration)}</span>
          </div>
        )}

        {/* Waveform Visualizer */}
        <div className="waveform-container">
          {isRecording || recordingState === 'paused' ? (
            <div className="waveform-bars">
              {renderWaveform()}
            </div>
          ) : recordingState === 'recorded' ? (
            <div className="audio-playback-container">
              <div className="playback-controls">
                <button 
                  className="playback-btn"
                  onClick={isPlaying ? pauseAudio : playAudio}
                >
                  {isPlaying ? <FaPause /> : <FaPlay />}
                </button>
                <div className="audio-progress">
                  <audio 
                    ref={audioRef} 
                    src={audioURL} 
                    onEnded={handleAudioEnded}
                    controls
                    style={{ display: 'none' }}
                  />
                  <div className="progress-bar">
                    <div 
                      className="progress-fill" 
                      style={{ width: '0%' }}
                    />
                  </div>
                  <span className="time-display">{formatTime(duration)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="waveform-placeholder">
              <FiVolume2 className="placeholder-icon" />
              <span>Press the microphone to start recording</span>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="recording-controls">
          <div className="controls-left">
            {recordingState === 'recorded' && (
              <>
                <button className="control-btn cancel-btn" onClick={cancelRecording}>
                  <FaTrash />
                  <span>Delete</span>
                </button>
                <button className="control-btn download-btn" onClick={downloadAudio}>
                  <FaDownload />
                  <span>Download</span>
                </button>
              </>
            )}
          </div>

          <div className="controls-center">
            {recordingState === 'idle' ? (
              <button 
                className="record-btn start-btn"
                onClick={startRecording}
              >
                <FaMicrophone />
              </button>
            ) : recordingState === 'recording' ? (
              <button 
                className="record-btn pause-btn"
                onClick={pauseRecording}
              >
                <FaPause />
              </button>
            ) : recordingState === 'paused' ? (
              <button 
                className="record-btn resume-btn"
                onClick={resumeRecording}
              >
                <FaMicrophone />
              </button>
            ) : recordingState === 'recorded' ? (
              <button 
                className="record-btn send-btn"
                onClick={sendAudio}
              >
                <FaCheck />
              </button>
            ) : null}
          </div>

          <div className="controls-right">
            {recordingState === 'recorded' && (
              <button className="control-btn cancel-btn" onClick={cancelRecording}>
                <FaTrash />
              </button>
            )}
            {recordingState !== 'idle' && recordingState !== 'recorded' && (
              <button 
                className="control-btn stop-btn"
                onClick={stopRecording}
              >
                <FaStop />
              </button>
            )}
          </div>
        </div>

        {/* Duration Limit Warning */}
        {isRecording && duration >= maxDuration - 10 && (
          <div className="duration-warning">
            ⚠️ Recording will stop in {maxDuration - duration} seconds
          </div>
        )}
      </div>
    </div>
  );
};

export default AudioRecorder;