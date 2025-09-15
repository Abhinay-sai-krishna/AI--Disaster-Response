import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Report, SeverityLevel, ReportType } from '../types';
import { MapIcon, SatelliteIcon, ThermometerIcon } from './Icons';

// Make Leaflet available to TypeScript
declare const L: any;

interface MapVisualizationProps {
  reports: Report[];
}

const SEVERITY_COLOR_MAP: Record<SeverityLevel, string> = {
  'Low': 'bg-green-500',
  'Medium': 'bg-yellow-500',
  'High': 'bg-orange-500 animate-pulse',
  'Critical': 'bg-red-500 animate-pulse',
  'Error': 'bg-gray-500',
};

// Map bounding box for a fictional area in rural AP, India
export const MAP_BOUNDS = {
  latMin: 16.8,
  latMax: 17.2,
  lngMin: 82.0,
  lngMax: 82.5,
};

type MapLayer = 'standard' | 'satellite' | 'heatmap';

const getIconSvg = (type: Report['type']): string => {
  const commonProps = `xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" class="w-full h-full text-white"`;
  switch (type) {
    case 'Fire':
      return `<svg ${commonProps}><path d="M10.68 13.31C10.26 12.5 9.11 12 8 12c-2.21 0-4 1.79-4 4s1.79 4 4 4c2.08 0 3.8-1.58 3.97-3.64"></path><path d="M14 12c0-2-2-4-4-4"></path><path d="M17.69 16.31C18.16 15.33 19.5 15 20 15c1.1 0 2 .9 2 2s-.9 2-2 2c-1.93 0-3.5-1.57-3.5-3.5 0-.62.17-1.2.47-1.69"></path><path d="M14 12a2 2 0 0 0-2-2"></path></svg>`;
    case 'Flood':
      return `<svg ${commonProps}><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5-2.5-2-4.5-2-4.5S8 6 8 8.5c-.5 2.5-2 4.5-4 6.5C2 16.1 1 18 1 20a7 7 0 0 0 7 7c0 0 1.5-2 3-2s3 2 3 2z"></path><path d="M12 12v10"></path><path d="m15.2 13.8-3.2-1.6-3.2 1.6"></path></svg>`;
    case 'Medical':
      return `<svg ${commonProps}><path d="M21.5 12H19L16 22l-4-20-4 20L5 12H2.5"></path></svg>`;
    case 'Supply':
      return `<svg ${commonProps}><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 0 2l-.15.08a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l-.22-.38a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1 0 2l.15-.08a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
    case 'Infrastructure':
      return `<svg ${commonProps}><path d="M5 22V8"></path><path d="M19 22V8"></path><path d="M2 8h20"></path><path d="M12 2v6"></path><path d="m2 15 10 7 10-7"></path><path d="m2 15 10-7 10 7"></path></svg>`;
    default:
      return '';
  }
};

const HeatmapLayer: React.FC<{ reports: Report[]; map: any }> = ({ reports, map }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    const drawHeatmap = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas || !map) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const bounds = map.getBounds();
        const mapSize = map.getSize();
        canvas.width = mapSize.x;
        canvas.height = mapSize.y;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        ctx.shadowBlur = 35;
        ctx.shadowColor = 'rgba(255, 80, 0, 0.7)';
        ctx.fillStyle = 'rgba(255, 80, 0, 0.8)';
        
        reports.forEach(report => {
            const reportLatLng = L.latLng(report.location.lat, report.location.lng);
            if (bounds.contains(reportLatLng)) {
                const point = map.latLngToContainerPoint(reportLatLng);
                ctx.beginPath();
                ctx.arc(point.x, point.y, Math.max(10, map.getZoom() * 2), 0, 2 * Math.PI);
                ctx.fill();
            }
        });

    }, [reports, map]);

    useEffect(() => {
        if (!map) return;
        
        map.on('moveend zoomend', drawHeatmap);
        drawHeatmap();

        return () => {
            map.off('moveend zoomend', drawHeatmap);
        }
    }, [map, drawHeatmap]);
    
    useEffect(() => {
        drawHeatmap();
    }, [reports, drawHeatmap]);

    return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-60 pointer-events-none" />;
};


export const MapVisualization: React.FC<MapVisualizationProps> = ({ reports }) => {
  const [activeReportId, setActiveReportId] = useState<number | null>(null);
  const [activeLayer, setActiveLayer] = useState<MapLayer>('standard');
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const tileLayersRef = useRef<Record<string, any>>({});
  const markersRef = useRef<Record<number, any>>({});
  const markersClusterRef = useRef<any>(null);
  
  const defaultCenter = {
    lat: (MAP_BOUNDS.latMax + MAP_BOUNDS.latMin) / 2,
    lng: (MAP_BOUNDS.lngMax + MAP_BOUNDS.lngMin) / 2,
  };

  const handleMarkerClick = (id: number) => {
    setActiveReportId(prevId => (prevId === id ? null : id));
  };
  
  // Initialize map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [defaultCenter.lat, defaultCenter.lng],
      zoom: 11,
      zoomControl: false,
      attributionControl: false,
    });
    mapRef.current = map;

    tileLayersRef.current = {
      standard: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'),
      satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}')
    };

    tileLayersRef.current.standard.addTo(map);

    const markersCluster = L.markerClusterGroup({
        chunkedLoading: true,
        maxClusterRadius: 60,
        iconCreateFunction: function (cluster: any) {
            const count = cluster.getChildCount();
            let size = 'small';
            if (count > 20) {
                size = 'large';
            } else if (count > 10) {
                size = 'medium';
            }
            return L.divIcon({
                html: `<div><span>${count}</span></div>`,
                className: `marker-cluster marker-cluster-${size}`,
                iconSize: L.point(40, 40)
            });
        }
    });

    markersCluster.on('clusterclick', (e: any) => {
      // Prevent default zoom behavior
      e.originalEvent.preventDefault();
      e.originalEvent.stopPropagation();

      if (!map) return;

      const childMarkers = e.layer.getAllChildMarkers();
      const typeCounts: Record<ReportType, number> = { 'Fire': 0, 'Flood': 0, 'Infrastructure': 0, 'Medical': 0, 'Supply': 0 };

      childMarkers.forEach((marker: any) => {
        const type = marker.options.reportType;
        if (type && typeCounts.hasOwnProperty(type)) {
          typeCounts[type]++;
        }
      });
      
      const sortedTypes = (Object.keys(typeCounts) as ReportType[]).filter(type => typeCounts[type] > 0).sort();

      let content = '<div class="w-48"><h4 class="font-bold text-sm mb-2 text-cyan-400 border-b border-slate-600 pb-1">Reports in Cluster</h4><ul class="space-y-1 mt-2">';
      sortedTypes.forEach(type => {
        content += `<li><button class="cluster-popup-button w-full text-left text-xs p-1 rounded hover:bg-slate-700 transition-colors flex justify-between items-center" data-type="${type}"><span>${type}</span> <span class="bg-slate-700 rounded-full px-1.5 font-semibold text-white">${typeCounts[type]}</span></button></li>`;
      });
      content += '</ul></div>';
      
      const popup = L.popup({ className: 'custom-leaflet-popup' })
        .setLatLng(e.layer.getLatLng())
        .setContent(content)
        .openOn(map);

      map.once('popupopen', () => {
        document.querySelectorAll('.cluster-popup-button').forEach(button => {
          button.addEventListener('click', (event) => {
            const target = event.currentTarget as HTMLElement;
            const selectedType = target.dataset.type;
            
            const filteredMarkers = childMarkers.filter((m: any) => m.options.reportType === selectedType);
            
            if (filteredMarkers.length > 0) {
              const featureGroup = L.featureGroup(filteredMarkers);
              map.fitBounds(featureGroup.getBounds().pad(0.2));
            }
            map.closePopup();
          });
        });
      });
    });

    markersClusterRef.current = markersCluster;
    map.addLayer(markersCluster);

    map.on('click', () => {
        setActiveReportId(null);
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [defaultCenter.lat, defaultCenter.lng]);

  // Handle layer changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    Object.values(tileLayersRef.current).forEach(layer => {
      if (map.hasLayer(layer)) map.removeLayer(layer);
    });
    
    const layerId = activeLayer === 'heatmap' ? 'satellite' : activeLayer;
    if (tileLayersRef.current[layerId]) {
        tileLayersRef.current[layerId].addTo(map);
    }
  }, [activeLayer]);

  // Update markers
  useEffect(() => {
    const markersCluster = markersClusterRef.current;
    if (!markersCluster) return;

    markersCluster.clearLayers();
    const newMarkers: Record<number, any> = {};

    reports.forEach(report => {
        const colorClass = report.severity ? SEVERITY_COLOR_MAP[report.severity] : 'bg-cyan-500';
        const iconMarkup = `<div class="w-8 h-8 rounded-full flex items-center justify-center ${colorClass} shadow-lg border-2 border-slate-900 p-1.5">${getIconSvg(report.type)}</div>`;
        
        const divIcon = L.divIcon({
            html: iconMarkup,
            className: '',
            iconSize: [32, 32],
            iconAnchor: [16, 32]
        });

        const popupContent = `<div class="w-56 bg-slate-800 text-white text-xs rounded-lg py-2 px-3 text-left shadow-lg border border-slate-700 -translate-x-1/2 left-1/2 relative bottom-2"><p class="font-bold text-sm text-cyan-400 mb-1">${report.type} - ${report.severity || 'Awaiting Analysis'}</p><p class="text-slate-300 my-1 text-sm leading-snug max-h-24 overflow-y-auto">${report.description}</p><p class="text-slate-500 text-[11px] border-t border-slate-700 pt-1 mt-2">from ${report.reporter}</p></div>`;

        const marker = L.marker([report.location.lat, report.location.lng], { 
            icon: divIcon,
            reportType: report.type // Attach custom data
        });
        marker.on('click', (e: any) => {
            L.DomEvent.stopPropagation(e);
            handleMarkerClick(report.id)
        });
        marker.bindPopup(popupContent, { offset: [0, -10], closeButton: false, className: 'custom-leaflet-popup' });
        
        newMarkers[report.id] = marker;
    });

    markersCluster.addLayers(Object.values(newMarkers));
    markersRef.current = newMarkers;

  }, [reports]);

  // Handle active report change (zoom & popup)
  useEffect(() => {
    const map = mapRef.current;
    const markersCluster = markersClusterRef.current;
    if (!map || !markersCluster) return;
    
    // Close any summary popups when an individual marker is selected
    if (activeReportId !== null) {
      map.closePopup();
    }
    
    if (activeReportId !== null) {
        const marker = markersRef.current[activeReportId];
        if (marker) {
            markersCluster.zoomToShowLayer(marker, () => {
                marker.openPopup();
            });
        }
    } else {
        // If no report is selected, close any open popup and reset the view
        map.closePopup();
        map.flyTo([defaultCenter.lat, defaultCenter.lng], 11, { animate: true, duration: 1 });
    }
  }, [activeReportId, defaultCenter.lat, defaultCenter.lng]);
  

  const layerOptions: { id: MapLayer, name: string, icon: React.ElementType }[] = [
    { id: 'standard', name: 'Standard', icon: MapIcon },
    { id: 'satellite', name: 'Satellite', icon: SatelliteIcon },
    { id: 'heatmap', name: 'Heatmap', icon: ThermometerIcon },
  ];

  return (
    <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700 h-[60vh] lg:h-auto flex-grow relative overflow-hidden flex flex-col">
      <div className="flex justify-between items-center mb-2 relative z-10">
        <h2 className="text-lg font-semibold text-white">Live Incident Map</h2>
        <div className="bg-slate-900/60 border border-slate-700 rounded-md p-1 flex gap-1 backdrop-blur-sm">
            {layerOptions.map(({ id, name, icon: Icon }) => (
            <button 
                key={id} 
                onClick={(e) => { e.stopPropagation(); setActiveLayer(id); }}
                className={`px-2 py-1 rounded-md text-xs flex items-center gap-1.5 transition-colors ${activeLayer === id ? 'bg-cyan-500 text-white' : 'text-slate-300 hover:bg-slate-700'}`}
                title={`Switch to ${name} view`}
            >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{name}</span>
            </button>
            ))}
        </div>
      </div>
      
      <div className="flex-grow w-full h-full relative rounded-md overflow-hidden border border-slate-700">
        <div ref={mapContainerRef} className="w-full h-full" style={{filter: activeLayer === 'heatmap' ? 'brightness(0.6) grayscale(0.5)' : 'none' }}></div>
        {activeLayer === 'heatmap' && mapRef.current && <HeatmapLayer reports={reports} map={mapRef.current} />}
      </div>
    </div>
  );
};
