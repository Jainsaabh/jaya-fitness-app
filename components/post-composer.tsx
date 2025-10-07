"use client"

import { useEffect, useRef, useState } from "react"
import { mutate } from "swr"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { type Group, type PostCategory, addPost, type User } from "@/lib/store"

type Props = {
  sessionUser: User
  groups: Group[]
}

export function PostComposer({ sessionUser, groups }: Props) {
  const [caption, setCaption] = useState("")
  const [category, setCategory] = useState<PostCategory>("post-workout")
  const [visibility, setVisibility] = useState<"public" | "group">("public")
  const [groupId, setGroupId] = useState<string>(groups[0]?.id || "")
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [audioFile, setAudioFile] = useState<File | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [mode, setMode] = useState<"video" | "audio" | "image">("video")

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])

  useEffect(() => {
    if (visibility === "group" && !groupId && groups[0]) setGroupId(groups[0].id)
  }, [visibility, groupId, groups])

  const startRecording = async () => {
    try {
      const constraints: MediaStreamConstraints =
        mode === "video" ? { video: { width: 640, height: 360 }, audio: true } : { audio: true }
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      streamRef.current = stream
      const recorder = new MediaRecorder(stream)
      recorderRef.current = recorder
      chunksRef.current = []
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data)
      }
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: mode === "video" ? "video/webm" : "audio/webm",
        })
        const file = new File([blob], mode === "video" ? "check-in.webm" : "voice-note.webm", {
          type: blob.type,
        })
        if (mode === "video") {
          setVideoFile(file)
        } else {
          setAudioFile(file)
        }
        // Stop tracks
        stream.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
      recorder.start()
      if (mode === "video" && videoRef.current) {
        // preview
        videoRef.current.srcObject = stream
        videoRef.current.muted = true
        videoRef.current.play().catch(() => {})
      }
    } catch (e) {
      console.error("Recording error:", e)
      alert("Recording is not available. Please check your camera/microphone permissions or use the file upload instead.")
    }
  }

  const stopRecording = () => {
    recorderRef.current?.stop()
  }

  const reset = () => {
    setCaption("")
    setVideoFile(null)
    setAudioFile(null)
    setImageFile(null)
    setCategory("post-workout")
    setVisibility("public")
  }

  const handlePost = async () => {
    const file = mode === "video" ? videoFile : mode === "audio" ? audioFile : imageFile
    if (!file) {
      alert("Please record or upload a file.")
      return
    }
    try {
      // Read the blob into a local object URL for demo purposes
      const localUrl = URL.createObjectURL(file)
      addPost({
        authorId: sessionUser.id,
        caption: caption.trim(),
        category,
        visibility,
        groupId: visibility === "group" ? groupId : undefined,
        media: {
          type: mode,
          url: localUrl,
          mime: file.type,
          name: file.name,
        },
      })
      // Refresh posts list
      mutate("posts")
      reset()
    } catch (error) {
      alert("Failed to create post. Please try again.")
      console.error(error)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button
          variant={mode === "video" ? "default" : "secondary"}
          onClick={() => setMode("video")}
          aria-pressed={mode === "video"}
        >
          Video
        </Button>
        <Button
          variant={mode === "audio" ? "default" : "secondary"}
          onClick={() => setMode("audio")}
          aria-pressed={mode === "audio"}
        >
          Voice
        </Button>
        <Button
          variant={mode === "image" ? "default" : "secondary"}
          onClick={() => setMode("image")}
          aria-pressed={mode === "image"}
        >
          Image
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="pt-6 space-y-3">
            {mode === "video" ? (
              <>
                <video
                  ref={videoRef}
                  className="w-full rounded-md bg-muted"
                  controls={!!videoFile}
                  src={videoFile ? URL.createObjectURL(videoFile) : undefined}
                  aria-label="Video preview"
                />
                <div className="flex gap-2">
                  <Button onClick={startRecording}>Record</Button>
                  <Button variant="secondary" onClick={stopRecording}>
                    Stop
                  </Button>
                  <Label className="ml-auto">
                    <span className="sr-only">Upload video</span>
                    <Input type="file" accept="video/*" onChange={(e) => setVideoFile(e.target.files?.[0] || null)} />
                  </Label>
                </div>
              </>
            ) : mode === "audio" ? (
              <>
                <div className="rounded-md bg-muted p-4 text-sm text-muted-foreground">
                  Use the buttons to record a short voice note (30–60s) or upload an audio file.
                </div>
                <div className="flex gap-2">
                  <Button onClick={startRecording}>Record</Button>
                  <Button variant="secondary" onClick={stopRecording}>
                    Stop
                  </Button>
                  <Label className="ml-auto">
                    <span className="sr-only">Upload audio</span>
                    <Input type="file" accept="audio/*" onChange={(e) => setAudioFile(e.target.files?.[0] || null)} />
                  </Label>
                </div>
                {audioFile && <audio className="w-full" controls src={URL.createObjectURL(audioFile)} />}
              </>
            ) : (
              <>
                {imageFile ? (
                  <img
                    src={URL.createObjectURL(imageFile)}
                    alt="Image preview"
                    className="w-full rounded-md bg-muted object-cover"
                  />
                ) : (
                  <div className="w-full h-64 rounded-md bg-muted flex items-center justify-center text-muted-foreground">
                    No image selected
                  </div>
                )}
                <div className="flex gap-2">
                  <Label className="flex-1">
                    <Button className="w-full" asChild>
                      <span>Upload Image</span>
                    </Button>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </Label>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <div className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <select
              id="category"
              className="w-full rounded-md border border-border bg-background px-3 py-2"
              value={category}
              onChange={(e) => setCategory(e.target.value as PostCategory)}
            >
              <option value="pre-workout">Pre-workout energy</option>
              <option value="post-workout">Post-workout reflection</option>
              <option value="rest-day">Rest day thoughts</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="visibility">Visibility</Label>
            <select
              id="visibility"
              className="w-full rounded-md border border-border bg-background px-3 py-2"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as "public" | "group")}
            >
              <option value="public">Public inspiration</option>
              <option value="group">My group only</option>
            </select>
          </div>

          {visibility === "group" && (
            <div className="space-y-2">
              <Label htmlFor="group">Post to group</Label>
              <select
                id="group"
                className="w-full rounded-md border border-border bg-background px-3 py-2"
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="caption">Caption</Label>
            <Textarea
              id="caption"
              placeholder="How did it go today?"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={reset}>
              Reset
            </Button>
            <Button onClick={handlePost}>Share</Button>
          </div>
        </div>
      </div>
    </div>
  )
}
