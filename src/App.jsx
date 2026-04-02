import React, { useState, useRef, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Activity, Zap, ImagePlus, Video, Shapes } from 'lucide-react'

const shapes = [
  { id: 'triangle', name: 'Sharp Triangle', type: 'triangle', x: 100, y: 150, size: 80, pressure: 8.5, frequency: 250, color: '#ef4444' },
  { id: 'circle', name: 'Soft Circle', type: 'circle', x: 280, y: 150, size: 60, pressure: 2.1, frequency: 50, color: '#3b82f6' },
  { id: 'rectangle', name: 'Flat Rectangle', type: 'rectangle', x: 420, y: 120, width: 100, height: 60, pressure: 4.2, frequency: 120, color: '#10b981' }
]

const imageObjects = {
  sponge: { name: 'Sponge', pressure: 1.25, frequency: 30, amplitude: 0.8, type: 'soft' },
  metal: { name: 'Metal Plate', pressure: 5.6, frequency: 150, amplitude: 1.5, type: 'hard' },
  fork: { name: 'Fork', pressure: 9.2, frequency: 280, amplitude: 2.2, type: 'sharp' }
}

export default function App() {
  const [mode, setMode] = useState(1)
  const [pressureData, setPressureData] = useState([])
  const [mode2Data, setMode2Data] = useState([])
  const [mode3Data, setMode3Data] = useState([])
  const [currentPressure, setCurrentPressure] = useState(0)
  const [isPressed, setIsPressed] = useState(false)
  const [motorOutput, setMotorOutput] = useState({ force: 0, frequency: 0, amplitude: 0, contact: 'None' })
  const [sharpAlert, setSharpAlert] = useState(false)
  const [webcamError, setWebcamError] = useState(null)
  const [detectedObject, setDetectedObject] = useState(null)
  const [objectDetector, setObjectDetector] = useState(null)
  const [detectorStatus, setDetectorStatus] = useState('Loading model...')

  const canvasRef = useRef(null)
  const videoRef = useRef(null)
  const dataIndexRef = useRef(0)

  // Draw mode 1 shapes
  useEffect(() => {
    if (mode !== 1) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.strokeStyle = '#1e293b'
    ctx.lineWidth = 1
    for (let x = 0; x <= canvas.width; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke()
    }
    for (let y = 0; y <= canvas.height; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke()
    }

    shapes.forEach(shape => {
      ctx.fillStyle = shape.color
      ctx.globalAlpha = 0.7
      if (shape.type === 'triangle') {
        ctx.beginPath(); ctx.moveTo(shape.x, shape.y - shape.size / 2); ctx.lineTo(shape.x + shape.size / 2, shape.y + shape.size / 2); ctx.lineTo(shape.x - shape.size / 2, shape.y + shape.size / 2); ctx.closePath(); ctx.fill()
      } else if (shape.type === 'circle') {
        ctx.beginPath(); ctx.arc(shape.x, shape.y, shape.size / 2, 0, Math.PI * 2); ctx.fill()
      } else if (shape.type === 'rectangle') {
        ctx.fillRect(shape.x - shape.width / 2, shape.y - shape.height / 2, shape.width, shape.height)
      }
      ctx.globalAlpha = 1
    })

    ctx.fillStyle = '#64748b'
    ctx.font = '12px monospace'
    ctx.fillText('Center Canvas', 10, 20)
  }, [mode])

  // Webcam for mode 3
  useEffect(() => {
    if (mode !== 3) return
    if (!navigator.mediaDevices?.getUserMedia) {
      setWebcamError('Webcam not supported')
      return
    }
    setWebcamError(null)
    navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      .then(stream => { if (videoRef.current) videoRef.current.srcObject = stream })
      .catch(err => setWebcamError(err.message))
  }, [mode])

  // Load the object detection model for Mode 2/3
  useEffect(() => {
    let isMounted = true
    setDetectorStatus('Loading model...')
    import('@tensorflow-models/coco-ssd').then(async coco => {
      const model = await coco.load()
      if (isMounted) {
        setObjectDetector(model)
        setDetectorStatus('Model loaded')
      }
    }).catch(err => {
      console.error('Model load failed:', err)
      setDetectorStatus('Model load failed')
    })
    return () => { isMounted = false }
  }, [])

  // Mode3: live detection on video feed via model
  useEffect(() => {
    if (mode !== 3 || !objectDetector) return
    const interval = setInterval(async () => {
      const video = videoRef.current
      if (!video || video.readyState < 3) return

      const predictions = await objectDetector.detect(video)
      if (predictions.length > 0) {
        const predicted = predictions[0]
        const profile = profileFromClass(predicted.class)
        setDetectedObject(profile)
        setCurrentPressure(profile.pressure)
        setSharpAlert(profile.type === 'sharp')
        setMotorOutput({ force: profile.pressure.toFixed(2), frequency: profile.frequency.toFixed(0), amplitude: profile.amplitude.toFixed(2), contact: profile.name })
        const next = { time: dataIndexRef.current, pressure: profile.pressure }
        setMode3Data(prev => [...prev.slice(-58), next])
        dataIndexRef.current += 1
      }
    }, 700)

    return () => clearInterval(interval)
  }, [mode, objectDetector])

  const handleCanvasMouseMove = (e) => {
    if (mode !== 1) return
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left) * (canvas.width / rect.width)
    const y = (e.clientY - rect.top) * (canvas.height / rect.height)

    let maxPressure = 0
    let selected = null

    shapes.forEach(shape => {
      let p = 0
      if (shape.type === 'triangle') {
        const d = Math.hypot(x - shape.x, y - shape.y)
        const threshold = shape.size / 1.5
        if (d < threshold) p = shape.pressure * (1 - d / threshold)
      } else if (shape.type === 'circle') {
        const d = Math.hypot(x - shape.x, y - shape.y)
        const threshold = shape.size / 2
        if (d < threshold) p = shape.pressure * (1 - d / threshold)
      } else if (shape.type === 'rectangle') {
        const dx = Math.abs(x - shape.x) - shape.width / 2
        const dy = Math.abs(y - shape.y) - shape.height / 2
        if (dx < 0 && dy < 0) {
          p = shape.pressure
        } else {
          const d = Math.sqrt(Math.max(0, dx) ** 2 + Math.max(0, dy) ** 2)
          if (d < 30) p = shape.pressure * (1 - d / 30)
        }
      }
      if (p > maxPressure) { maxPressure = p; selected = shape }
    })

    const finalPressure = isPressed ? maxPressure * 1.5 : maxPressure
    setCurrentPressure(finalPressure)
    setSharpAlert(selected?.id === 'triangle')

    const contact = selected ? selected.name : 'None'
    setMotorOutput({ force: finalPressure.toFixed(2), frequency: selected ? (selected.frequency + (isPressed ? 50 : 0)).toFixed(0) : '0', amplitude: (finalPressure * 0.8).toFixed(2), contact })
    setPressureData(prev => [...prev.slice(-58), { time: dataIndexRef.current, pressure: finalPressure }])
    dataIndexRef.current += 1
  }

  const handleCanvasMouseLeave = () => {
    if (mode !== 1) return
    setIsPressed(false)
    setCurrentPressure(0)
    setMotorOutput({ force: 0, frequency: 0, amplitude: 0, contact: 'None' })
    setSharpAlert(false)
  }

  const [mode2URL, setMode2URL] = useState('')

  const applyMode2Result = (result) => {
    setDetectedObject(result)
    setCurrentPressure(result.pressure)
    setMotorOutput({ force: result.pressure.toFixed(2), frequency: result.frequency.toFixed(0), amplitude: result.amplitude.toFixed(2), contact: result.name })
    setSharpAlert(result.type === 'sharp')
    setMode2Data(Array.from({ length: 60 }, (_, i) => ({ time: i, pressure: result.pressure * (0.8 + 0.2 * Math.sin(i * 0.2)) })))
  }

  const handleMode2Upload = async (e) => {
    const file = e.target.files?.[0]
    if (!file || !objectDetector) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.src = url
    img.crossOrigin = 'anonymous'
    img.onload = async () => {
      const predictions = await objectDetector.detect(img)
      URL.revokeObjectURL(url)
      if (predictions.length > 0) {
        const profile = profileFromClass(predictions[0].class)
        applyMode2Result(profile)
      } else {
        applyMode2Result({ name: 'Unknown', pressure: 3.1, frequency: 80, amplitude: 1.0, type: 'medium' })
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      setDetectorStatus('Image load failed')
    }
  }

  const handleMode2URL = async () => {
    if (!mode2URL || !objectDetector) return
    const img = new Image()
    img.src = mode2URL
    img.crossOrigin = 'anonymous'
    img.onload = async () => {
      const predictions = await objectDetector.detect(img)
      if (predictions.length > 0) {
        const profile = profileFromClass(predictions[0].class)
        applyMode2Result(profile)
      } else {
        applyMode2Result({ name: 'Unknown', pressure: 3.1, frequency: 80, amplitude: 1.0, type: 'medium' })
      }
    }
    img.onerror = () => setDetectorStatus('Failed to load URL image')
  }

  const resetState = () => {
    setPressureData([])
    setMode2Data([])
    setMode3Data([])
    setCurrentPressure(0)
    setIsPressed(false)
    setMotorOutput({ force: 0, frequency: 0, amplitude: 0, contact: 'None' })
    setSharpAlert(false)
    setDetectedObject(null)
    dataIndexRef.current = 0
    setWebcamError(null)
  }

  const chartData = mode === 1 ? pressureData : mode === 2 ? mode2Data : mode3Data
  const chartTitle = mode === 1 ? 'Mode 1 Pressure (Shapes)' : mode === 2 ? 'Mode 2 Pressure' : 'Mode 3 Pressure' 

  return (
    <div className="min-h-screen bg-slate-950 p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold neon-text mb-3">Haptic Feedback Simulator</h1>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {[1, 2, 3].map(m => (
            <button key={m} onClick={() => { setMode(m); resetState() }} className={`py-2 rounded ${mode === m ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800/80 text-slate-300'}`}>
              Mode {m}
            </button>
          ))}
        </div>

        <div className="mb-4 p-4 rounded-lg bg-slate-900/60 border border-cyan-500/30">
          <p className="text-sm text-cyan-300">Mode {mode} active:</p>
          <p className="text-xl font-semibold text-white">
            {mode === 1 && 'Proof of concept shapes (triangle/circle/rectangle)'}
            {mode === 2 && 'Image upload detection (sponge/metal/fork mapping)'}
            {mode === 3 && 'Live video detection (dynamic pressure updates)'}
          </p>
        </div>

        {mode === 2 && (
          <div className="mb-4 p-4 rounded-lg bg-slate-900/60 border border-cyan-500/30">
            <p className="text-sm text-cyan-200 mb-2">Image detection (via COCO-SSD) - upload a file or paste URL.</p>
            <p className="text-xs text-slate-400 mb-2">{detectorStatus}</p>
            <input type="file" accept="image/*" onChange={handleMode2Upload} className="w-full p-2 rounded bg-slate-800 border border-slate-700 mb-2" />
            <div className="flex gap-2">
              <input value={mode2URL} onChange={(e) => setMode2URL(e.target.value)} placeholder="Paste image URL here" className="flex-1 p-2 rounded bg-slate-800 border border-slate-700" />
              <button onClick={handleMode2URL} className="px-3 rounded bg-cyan-500 text-slate-950">Apply</button>
            </div>
            {detectedObject && <p className="mt-2 text-sm text-slate-200">Detected: {detectedObject.name} ({detectedObject.type})</p>}
          </div>
        )}

        {mode === 3 && (
          <div className="mb-4 grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-cyan-500/30 overflow-hidden">
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-64 object-cover" />
              {webcamError && <p className="p-2 text-xs text-red-300">Webcam error: {webcamError}</p>}
            </div>
            <div className={`rounded-lg p-3 ${sharpAlert ? 'bg-red-500/20' : 'bg-slate-900/40'} border ${sharpAlert ? 'border-red-400' : 'border-cyan-500/30'}`}>
              <p className="text-sm text-cyan-200">Live detection from video stream</p>
              <p className="text-lg font-bold text-slate-100">{detectedObject ? detectedObject.name : 'No object detected yet'}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            <div className="dashboard-border glow-cyan bg-slate-900/50 p-4 mb-6">
              <h2 className="text-xl neon-text mb-2 flex items-center gap-2"><Shapes size={18} /> Workspace</h2>
              {mode === 1 && (
                <div className="relative">
                  <canvas ref={canvasRef} width={600} height={350} className="w-full border-2 border-cyan-500/50 rounded-lg cursor-crosshair" onMouseMove={handleCanvasMouseMove} onMouseDown={() => setIsPressed(true)} onMouseUp={() => setIsPressed(false)} onMouseLeave={handleCanvasMouseLeave} />
                  {sharpAlert && <div className="absolute inset-0 bg-red-500/25 rounded-lg pointer-events-none animate-pulse" />}
                </div>
              )}
              {mode === 2 && <div className="p-4 rounded-lg bg-slate-800 border border-cyan-500/30 text-slate-300">Use image upload tool above to generate mode 2 output. No interactive shape canvas in Mode 2.</div>}
              {mode === 3 && <div className="p-4 rounded-lg bg-slate-800 border border-cyan-500/30 text-slate-300">Live video mode. No static shape canvas in Mode 3.</div>}
            </div>

            <div className="dashboard-border glow-cyan bg-slate-900/50 p-4">
              <h2 className="text-xl neon-text mb-2 flex items-center gap-2"><Activity size={18} /> {chartTitle}</h2>
              <div className="bg-slate-950/80 rounded-lg p-4 h-64">
                {chartData.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                      <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 12 }} />
                      <YAxis stroke="#64748b" tick={{ fontSize: 12 }} label={{ value: 'Pressure (N)', angle: -90, position: 'insideLeft' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #06b6d4' }} labelStyle={{ color: '#06b6d4' }} formatter={value => Number(value).toFixed(2)} />
                      <Line type="monotone" dataKey="pressure" stroke="#06b6d4" strokeWidth={2} dot={false} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-500 font-mono">No data available. Interact by moving cursor (Mode 1) or uploading/streaming (Mode 2/3).</div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="dashboard-border glow-blue bg-slate-900/50 p-4 sticky top-6">
              <h2 className="text-lg neon-text mb-4 flex items-center gap-2"><Zap size={18} /> Motor Output</h2>
              <div className="p-3 rounded-lg bg-slate-950/80 border border-blue-500/30 mb-3">
                <p className="text-xs text-blue-300">Contact</p>
                <p className="text-xl text-blue-400 font-bold">{motorOutput.contact}</p>
              </div>
              <div className="space-y-2">
                <div className="p-2 rounded-lg bg-slate-950/80 border border-cyan-500/30"><p className="text-xs text-cyan-300">Force</p><p className="text-2xl text-cyan-300 font-bold">{motorOutput.force} N</p></div>
                <div className="p-2 rounded-lg bg-slate-950/80 border border-purple-500/30"><p className="text-xs text-purple-300">Frequency</p><p className="text-2xl text-purple-300 font-bold">{motorOutput.frequency} Hz</p></div>
                <div className="p-2 rounded-lg bg-slate-950/80 border border-pink-500/30"><p className="text-xs text-pink-300">Amplitude</p><p className="text-2xl text-pink-300 font-bold">{motorOutput.amplitude} mm</p></div>
              </div>
              <div className={`mt-4 p-3 rounded-lg border ${sharpAlert ? 'border-red-400 bg-red-500/20' : 'border-emerald-400 bg-emerald-500/10'}`}>
                <p className="text-xs text-slate-300">Real-time</p>
                <p className="text-3xl text-green-300 font-bold">{currentPressure.toFixed(2)}</p>
                <p className="text-xs text-slate-200">Status: {sharpAlert ? 'Sharp contact' : 'Stable'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
