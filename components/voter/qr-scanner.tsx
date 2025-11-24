"use client"

import { useRef, useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

declare global {
  interface Window {
    jsQR: any
  }
}

export default function VoterQRScanner({ onScanned }: { onScanned: (token: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [scanning, setScanning] = useState(false)
  const [manualInput, setManualInput] = useState("")
  const [jsQRReady, setJsQRReady] = useState(false)
  const [cameraPermission, setCameraPermission] = useState<"pending" | "granted" | "denied">("pending")
  const scanningRef = useRef(false)

  // Load jsQR library
  useEffect(() => {
    const script = document.createElement("script")
    script.src = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js"
    script.onload = () => setJsQRReady(true)
    script.onerror = () => setError("Failed to load QR scanner library")
    document.head.appendChild(script)
    return () => {
      document.head.removeChild(script)
    }
  }, [])

  const startCamera = async () => {
    if (!jsQRReady) {
      setError("QR scanner is still loading. Please wait...")
      return
    }

    try {
      setError(null)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        setCameraPermission("granted")
        videoRef.current.onloadedmetadata = () => {
          startScanning()
        }
      }
    } catch (err: any) {
      console.error("Camera error:", err)
      setCameraPermission("denied")
      if (err.name === "NotAllowedError") {
        setError("Camera access denied. Please allow camera permissions in your browser settings or enter QR code manually.")
      } else if (err.name === "NotFoundError") {
        setError("No camera found. Please enter QR code manually.")
      } else {
        setError("Unable to access camera. Please enter QR code manually.")
      }
      setScanning(false)
    }
  }

  const startScanning = () => {
    const canvas = canvasRef.current
    const video = videoRef.current
    if (!canvas || !video || !jsQRReady) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    scanningRef.current = true
    setScanning(true)

    const scanFrame = () => {
      if (!scanningRef.current) return

      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth
        canvas.height = video.videoHeight
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const code = window.jsQR(imageData.data, imageData.width, imageData.height)
        if (code) {
          console.log("QR Code detected:", code.data)
          stopCamera()
          onScanned(code.data)
          return
        }
      }

      if (scanningRef.current) {
        requestAnimationFrame(scanFrame)
      }
    }

    scanFrame()
  }

  const stopCamera = () => {
    scanningRef.current = false
    setScanning(false)
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks()
      tracks.forEach((track) => track.stop())
      videoRef.current.srcObject = null
    }
  }

  const handleManualEntry = () => {
    if (manualInput.trim()) {
      console.log("Manual entry:", manualInput)
      onScanned(manualInput.trim())
      setManualInput("")
    }
  }

  useEffect(() => {
    return () => {
      scanningRef.current = false
      stopCamera()
    }
  }, [])

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary/10 flex items-center justify-center p-4 relative">
      {/* Background animation */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 right-10 w-72 h-72 bg-primary/15 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 left-10 w-72 h-72 bg-accent/15 rounded-full blur-3xl animate-float" style={{ animationDelay: "2s" }} />
      </div>
      <div className="relative z-10 w-full max-w-md">
        <Card className="border-2 border-primary/30 shadow-2xl backdrop-blur-sm">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl font-black bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">Filmlytic</CardTitle>
            <CardDescription className="text-base mt-2">Scan your ticket QR code</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Video Scanner */}
            <div className="relative w-full aspect-square bg-slate-900 rounded-2xl overflow-hidden border-2 border-primary/30">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
              <canvas ref={canvasRef} className="hidden" />
              {/* Scanner crosshair overlay */}
              {scanning && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-48 h-48 border-2 border-primary rounded-lg shadow-lg shadow-primary/50" />
                  <div className="absolute top-10 left-10 w-4 h-4 border-t-2 border-l-2 border-primary" />
                  <div className="absolute top-10 right-10 w-4 h-4 border-t-2 border-r-2 border-primary" />
                  <div className="absolute bottom-10 left-10 w-4 h-4 border-b-2 border-l-2 border-primary" />
                  <div className="absolute bottom-10 right-10 w-4 h-4 border-b-2 border-r-2 border-primary" />
                </div>
              )}
              {/* Camera not started overlay */}
              {!scanning && cameraPermission === "pending" && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80">
                  <div className="text-center p-6">
                    <p className="text-white mb-4">Click below to start scanning</p>
                  </div>
                </div>
              )}
            </div>
            {/* Start/Stop Camera Button */}
            <div className="space-y-3">
              {!scanning ? (
                <Button onClick={startCamera} disabled={!jsQRReady} className="w-full bg-gradient-to-r from-primary to-secondary hover:shadow-lg transition-all font-bold h-12">
                  {!jsQRReady ? "Loading Scanner..." : "Start Camera Scan"}
                </Button>
              ) : (
                <Button onClick={stopCamera} variant="outline" className="w-full font-bold h-12">
                  Stop Scanning
                </Button>
              )}
            </div>
            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-sm text-red-600 dark:text-red-400 text-center">
                {error}
              </div>
            )}
            {/* Manual Entry Fallback */}
            <div className="space-y-3 pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground text-center font-semibold">Can't scan? Enter manually</p>
              <input
                type="text"
                placeholder="Enter QR token"
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleManualEntry()}
                className="w-full px-4 py-3 rounded-lg border border-border bg-input text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <Button onClick={handleManualEntry} disabled={!manualInput.trim()} className="w-full bg-gradient-to-r from-primary to-secondary hover:shadow-lg transition-all font-bold">
                Submit Token
              </Button>
            </div>
            {/* Scanning Status */}
            <div className="text-center">
              <p className="text-xs text-muted-foreground">
                {scanning && jsQRReady ? (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                    Scanning for QR code...
                  </span>
                ) : jsQRReady ? (
                  "Ready to scan"
                ) : (
                  "Initializing scanner..."
                )}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
