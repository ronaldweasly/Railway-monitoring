# Locomotive Monitoring System - React Frontend

This is a React/Vite frontend application for real-time locomotive monitoring with interactive maps and health dashboards.

## Features

- 🗺️ **Interactive Map**: Real-time tracking of locomotives on an interactive map using Leaflet
- 📊 **Health Dashboard**: Detailed health metrics with charts and historical data
- 🚂 **Fleet Overview**: View all locomotives with status indicators (Running, Idle, Maintenance)
- 📈 **Real-time Updates**: Live simulation of locomotive movement and health data
- 🎨 **Modern UI**: Dark-themed interface built with Tailwind CSS

## Prerequisites

- Node.js 18+ and npm/yarn/pnpm
- Python 3.8+ (for Flask backend)

## Installation

1. Install dependencies:
```bash
npm install
# or
yarn install
# or
pnpm install
```

## Development

Run the development server:
```bash
npm run dev
```

The app will be available at `http://localhost:3000`

## Building for Production

Build the production-ready bundle:
```bash
npm run build
```

The built files will be in the `dist/` directory.

Preview the production build:
```bash
npm run preview
```

## Project Structure

```
├── src/
│   ├── components/          # React components
│   │   ├── MapComponent.tsx      # Interactive map with locomotive markers
│   │   ├── LocoList.tsx          # List of locomotives
│   │   ├── LocoDetails.tsx       # Locomotive details panel
│   │   └── TrainHealthDashboard.tsx  # Health metrics dashboard
│   ├── types.ts             # TypeScript type definitions
│   ├── routes.ts            # Railway route coordinates
│   ├── constants.ts         # Initial data and thresholds
│   ├── App.tsx              # Main app component
│   └── index.tsx            # React entry point
├── public/                  # Static assets
├── index.html               # HTML entry point
├── vite.config.ts           # Vite configuration
├── tsconfig.json            # TypeScript configuration
└── package.json             # Dependencies and scripts
```

## Integration with Flask Backend

The React frontend can be integrated with the Flask backend in two ways:

### Option 1: Separate Development Servers
- Run Flask backend on `http://localhost:5000`
- Run React frontend on `http://localhost:3000`
- Configure API endpoints in React to point to Flask backend

### Option 2: Serve React Build from Flask
1. Build the React app: `npm run build`
2. Serve the `dist/` folder as static files in Flask
3. Add a Flask route to serve `index.html` for all routes (for React Router)

## Technologies Used

- **React 19** - UI framework
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Leaflet** - Interactive maps
- **React-Leaflet** - React bindings for Leaflet
- **Chart.js** - Data visualization
- **React-ChartJS-2** - React bindings for Chart.js
- **Tailwind CSS** - Styling
- **Lucide React** - Icons
- **date-fns** - Date formatting

## License

This project is part of the SLCMS (Smart Locomotive Condition Monitoring System).

