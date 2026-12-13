"use client";

import { useEffect, useRef, useState } from "react";
import { Button, FileButton, Group, Paper, Stack, Text } from "@mantine/core";
import { IconMicrophone, IconUpload } from "@tabler/icons-react";

const audioTypes: Record<string, string> = {
  wav: "audio/wav",
  mp3: "audio/mpeg",
  flac: "audio/flac",
  ogg: "audio/ogg",
};

function audioBufferToWav(audioBuffer: AudioBuffer): Blob {
  const frameCount = audioBuffer.length;
  const wavBuffer = new ArrayBuffer(44 + frameCount * 2);
  const view = new DataView(wavBuffer);
  const channels = Array.from({ length: audioBuffer.numberOfChannels }, (_, index) =>
    audioBuffer.getChannelData(index),
  );
  const writeText = (offset: number, value: string) => {
    for (let index = 0; index < value.length; index += 1) {
      view.setUint8(offset + index, value.charCodeAt(index));
    }
  };

  writeText(0, "RIFF");
  view.setUint32(4, 36 + frameCount * 2, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, audioBuffer.sampleRate, true);
  view.setUint32(28, audioBuffer.sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, frameCount * 2, true);

  for (let frame = 0; frame < frameCount; frame += 1) {
    const sample = channels.reduce((sum, channel) => sum + channel[frame], 0) / channels.length;
    const clipped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + frame * 2, clipped < 0 ? clipped * 0x8000 : clipped * 0x7fff, true);
  }

  return new Blob([wavBuffer], { type: "audio/wav" });
}

type VoiceCaptureFieldProps = {
  title?: string;
  description?: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
  onError?: (message: string) => void;
};

export function VoiceCaptureField({
  title = "Voice enrollment",
  description = "Your audio is processed to create a voiceprint. The original recording is not stored.",
  file,
  onFileChange,
  onError,
}: VoiceCaptureFieldProps) {
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorder = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  useEffect(() => {
    return () => mediaRecorder.current?.stream.getTracks().forEach((track) => track.stop());
  }, []);

  const handleSelectFile = (selected: File | null) => {
    if (!selected) return;
    const extension = selected.name.split(".").pop()?.toLowerCase() || "";
    if (!audioTypes[extension] || selected.size === 0 || selected.size > 25 * 1024 * 1024) {
      onError?.("Choose a non-empty WAV, MP3, FLAC, or OGG file no larger than 25 MB.");
      return;
    }

    const normalizedFile = new File([selected], selected.name, { type: audioTypes[extension] });
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(URL.createObjectURL(normalizedFile));
    onFileChange(normalizedFile);
    onError?.("");
  };

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorder.current?.stop();
      setIsRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      mediaRecorder.current = recorder;
      recorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        setIsRecording(false);
        const audioContext = new AudioContext();
        try {
          const recordedBlob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
          const decoded = await audioContext.decodeAudioData(await recordedBlob.arrayBuffer());
          const recordedFile = new File(
            [audioBufferToWav(decoded)],
            `voice-recording-${Date.now()}.wav`,
            { type: "audio/wav" },
          );
          handleSelectFile(recordedFile);
        } catch (recordError) {
          console.error("Could not convert recorded audio to WAV:", recordError);
          onError?.("The recording could not be converted to WAV. Upload an audio file instead.");
        } finally {
          await audioContext.close();
        }
      };
      recorder.start();
      setIsRecording(true);
      onError?.("");
    } catch (recordError) {
      console.error("Microphone recording failed:", recordError);
      onError?.("Microphone access is unavailable. Allow microphone access or upload an audio file.");
    }
  };

  return (
    <Paper p="md" bg="gray.0">
      <Stack gap="sm">
        <Group gap="xs">
          <IconMicrophone size={20} color="var(--mantine-color-brand-7)" />
          <Text fw={600}>{title}</Text>
        </Group>
        <Text size="sm" c="dimmed">{description}</Text>
        <Group>
          <Button
            variant={isRecording ? "light" : "default"}
            color={isRecording ? "red" : "brand"}
            leftSection={<IconMicrophone size={16} />}
            onClick={toggleRecording}
          >
            {isRecording ? "Stop recording" : "Record sample"}
          </Button>
          <FileButton
            onChange={handleSelectFile}
            accept=".wav,.mp3,.flac,.ogg,audio/wav,audio/mpeg,audio/flac,audio/ogg"
          >
            {(props) => (
              <Button {...props} variant="default" leftSection={<IconUpload size={16} />}>
                Upload audio
              </Button>
            )}
          </FileButton>
          {file && (
            <Button
              variant="subtle"
              color="gray"
              size="xs"
              onClick={() => {
                if (audioUrl) URL.revokeObjectURL(audioUrl);
                setAudioUrl(null);
                onFileChange(null);
              }}
            >
              Clear
            </Button>
          )}
        </Group>
        {file && <Text size="sm" c="success.7">{file.name}</Text>}
        {audioUrl && <audio controls src={audioUrl} style={{ width: "100%" }} />}
      </Stack>
    </Paper>
  );
}
