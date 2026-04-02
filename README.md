# Haptic Feedback Simulator

This project is a React-based haptic feedback simulator that uses interactive shapes, image uploads, and live video feeds to simulate pressure and motor outputs for engineering testing. It features three modes with real-time charts, TensorFlow.js object detection for accurate profiling, and a high-tech dashboard interface.

## Features

- **Mode 1: Proof of Concept** - Interactive canvas with shapes (triangle, circle, rectangle) that generate pressure data based on cursor position.
- **Mode 2: Image Upload Detection** - Upload images or provide URLs for object detection using TensorFlow.js COCO-SSD model to simulate haptic feedback.
- **Mode 3: Live Video Detection** - Real-time webcam feed with live object detection for continuous haptic simulation.
- Real-time pressure data visualization with line charts.
- Motor output panel displaying force, frequency, amplitude, and contact type.
- Sharp object alerts with visual feedback.
- High-tech engineering dashboard styling with neon effects.

## Technologies Used

- React 18.2.0
- Vite 4.4.0
- Tailwind CSS 3.3.0
- Recharts 2.10.0
- TensorFlow.js 4.10.0 & COCO-SSD 2.2.2
- Lucide React for icons

## Setup Instructions

1. Clone or navigate to the project directory.
2. Install dependencies: `npm install`
3. Start the development server: `npm run dev`
4. Open your browser to `http://localhost:5173`

## Build for Production

Run `npm run build` to create a production build in the `dist` folder.

## Deployment

The app can be deployed to static hosting platforms like Netlify, Vercel, or GitHub Pages. For Netlify:

1. Build the project: `npm run build`
2. Deploy using Netlify CLI: `netlify deploy --prod --dir=dist`

## Usage

- Switch between modes using the tabs at the top.
- In Mode 1, move your cursor over the shapes on the canvas.
- In Mode 2, upload an image or paste a URL to detect objects.
- In Mode 3, allow webcam access for live detection.
- Monitor the pressure chart and motor output panel for real-time feedback.

## License

This project is for educational purposes.

## Technology Stack

- **React 18** - UI framework
- **Vite** - Build tool
- **Tailwind CSS** - Styling
- **Recharts** - Real-time data visualization
- **Lucide Icons** - UI icons

## File Structure

```
CSS_382_P1/
├── src/
│   ├── App.jsx          # Main component with canvas and dashboard
│   ├── main.jsx         # React entry point
│   └── index.css        # Tailwind and custom styles
├── index.html           # HTML entry point
├── package.json         # Dependencies
├── vite.config.js       # Vite configuration
├── tailwind.config.js   # Tailwind CSS configuration
└── postcss.config.js    # PostCSS configuration
```

## Performance Notes

- Pressure data is limited to the last 60 points for smooth visualization
- Canvas updates occur on mouse events for real-time responsiveness
- Motor output recalculates on every cursor movement

Enjoy simulating haptic feedback! 🎮✨
