import React, { useState, useEffect } from 'react';
import PerformanceTrendChart from './PerformanceTrendChart';

const TitleIterationTracker = () => {
  const [videos, setVideos] = useState([]);
  const [selectedVideoId, setSelectedVideoId] = useState(null);
  const [showAddVideo, setShowAddVideo] = useState(false);
  const [showAddIteration, setShowAddIteration] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showBatchExportMenu, setShowBatchExportMenu] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importData, setImportData] = useState(null);
  const [importMode, setImportMode] = useState('merge'); // 'merge' or 'replace'

  // New video form state
  const [newVideoTitle, setNewVideoTitle] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [initialViews, setInitialViews] = useState('');
  const [initialCTR, setInitialCTR] = useState('');

  // New iteration form state
  const [iterationTitle, setIterationTitle] = useState('');
  const [iterationViews, setIterationViews] = useState('');
  const [iterationCTR, setIterationCTR] = useState('');
  const [iterationNotes, setIterationNotes] = useState('');

  // Load from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('titleIterationTracker');
    if (saved) {
      const parsed = JSON.parse(saved);
      setVideos(parsed);
      if (parsed.length > 0 && !selectedVideoId) {
        setSelectedVideoId(parsed[0].id);
      }
    }
  }, []);

  // Save to localStorage whenever videos change
  useEffect(() => {
    if (videos.length > 0) {
      localStorage.setItem('titleIterationTracker', JSON.stringify(videos));
    }
  }, [videos]);

  const selectedVideo = videos.find(v => v.id === selectedVideoId);

  const addVideo = () => {
    if (!newVideoTitle.trim()) return;

    const newVideo = {
      id: Date.now().toString(),
      url: newVideoUrl.trim(),
      createdAt: new Date().toISOString(),
      iterations: [
        {
          id: Date.now().toString(),
          title: newVideoTitle.trim(),
          views: initialViews ? parseInt(initialViews) : null,
          ctr: initialCTR ? parseFloat(initialCTR) : null,
          date: new Date().toISOString(),
          notes: 'Initial version'
        }
      ]
    };

    setVideos([...videos, newVideo]);
    setSelectedVideoId(newVideo.id);
    setShowAddVideo(false);
    setNewVideoTitle('');
    setNewVideoUrl('');
    setInitialViews('');
    setInitialCTR('');
  };

  const addIteration = () => {
    if (!iterationTitle.trim() || !selectedVideoId) return;

    const updatedVideos = videos.map(video => {
      if (video.id === selectedVideoId) {
        return {
          ...video,
          iterations: [
            ...video.iterations,
            {
              id: Date.now().toString(),
              title: iterationTitle.trim(),
              views: iterationViews ? parseInt(iterationViews) : null,
              ctr: iterationCTR ? parseFloat(iterationCTR) : null,
              date: new Date().toISOString(),
              notes: iterationNotes.trim()
            }
          ]
        };
      }
      return video;
    });

    setVideos(updatedVideos);
    setShowAddIteration(false);
    setIterationTitle('');
    setIterationViews('');
    setIterationCTR('');
    setIterationNotes('');
  };

  const deleteVideo = (videoId) => {
    if (!confirm('Delete this video and all its iterations?')) return;
    const updated = videos.filter(v => v.id !== videoId);
    setVideos(updated);
    if (selectedVideoId === videoId) {
      setSelectedVideoId(updated.length > 0 ? updated[0].id : null);
    }
  };

  const deleteIteration = (iterationId) => {
    if (!selectedVideoId) return;
    const video = videos.find(v => v.id === selectedVideoId);
    if (video.iterations.length <= 1) {
      alert('Cannot delete the only iteration. Delete the entire video instead.');
      return;
    }

    const updatedVideos = videos.map(v => {
      if (v.id === selectedVideoId) {
        return {
          ...v,
          iterations: v.iterations.filter(i => i.id !== iterationId)
        };
      }
      return v;
    });
    setVideos(updatedVideos);
  };

  const calculateDiff = (oldTitle, newTitle) => {
    const oldWords = oldTitle.toLowerCase().split(/\s+/);
    const newWords = newTitle.toLowerCase().split(/\s+/);
    
    const added = newWords.filter(w => !oldWords.includes(w));
    const removed = oldWords.filter(w => !newWords.includes(w));
    
    return { added, removed };
  };

  const calculateImprovement = (oldMetric, newMetric) => {
    if (!oldMetric || !newMetric) return null;
    const change = ((newMetric - oldMetric) / oldMetric) * 100;
    return change;
  };

  const detectPatterns = () => {
    if (!selectedVideo || selectedVideo.iterations.length < 2) return [];

    const patterns = [];
    
    for (let i = 1; i < selectedVideo.iterations.length; i++) {
      const prev = selectedVideo.iterations[i - 1];
      const curr = selectedVideo.iterations[i];
      
      const diff = calculateDiff(prev.title, curr.title);
      const ctrChange = calculateImprovement(prev.ctr, curr.ctr);
      const viewsChange = calculateImprovement(prev.views, curr.views);

      if (diff.added.length > 0 || diff.removed.length > 0) {
        patterns.push({
          from: i - 1,
          to: i,
          diff,
          ctrChange,
          viewsChange,
          prevTitle: prev.title,
          currTitle: curr.title
        });
      }
    }

    return patterns;
  };

  const formatDate = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const exportToCSV = () => {
    if (!selectedVideo) return;

    let csv = 'Version,Title,Date,Views,CTR %,Views Change %,CTR Change %,Notes\n';

    selectedVideo.iterations.forEach((iteration, index) => {
      const prevIteration = index > 0 ? selectedVideo.iterations[index - 1] : null;
      const ctrChange = prevIteration ? calculateImprovement(prevIteration.ctr, iteration.ctr) : null;
      const viewsChange = prevIteration ? calculateImprovement(prevIteration.views, iteration.views) : null;

      // Escape commas and quotes in text fields
      const escapeCSV = (str) => {
        if (!str) return '';
        str = str.toString();
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      csv += `${index + 1},`;
      csv += `${escapeCSV(iteration.title)},`;
      csv += `${formatDate(iteration.date)},`;
      csv += `${iteration.views || ''},`;
      csv += `${iteration.ctr || ''},`;
      csv += `${viewsChange !== null ? viewsChange.toFixed(1) : ''},`;
      csv += `${ctrChange !== null ? ctrChange.toFixed(1) : ''},`;
      csv += `${escapeCSV(iteration.notes || '')}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `title-iterations-${selectedVideo.id}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  const exportToJSON = () => {
    if (!selectedVideo) return;

    const exportData = {
      videoId: selectedVideo.id,
      videoUrl: selectedVideo.url,
      createdAt: selectedVideo.createdAt,
      totalIterations: selectedVideo.iterations.length,
      iterations: selectedVideo.iterations.map((iteration, index) => {
        const prevIteration = index > 0 ? selectedVideo.iterations[index - 1] : null;
        const ctrChange = prevIteration ? calculateImprovement(prevIteration.ctr, iteration.ctr) : null;
        const viewsChange = prevIteration ? calculateImprovement(prevIteration.views, iteration.views) : null;

        return {
          version: index + 1,
          title: iteration.title,
          date: iteration.date,
          views: iteration.views,
          ctr: iteration.ctr,
          notes: iteration.notes,
          improvements: {
            ctrChange: ctrChange !== null ? parseFloat(ctrChange.toFixed(1)) : null,
            viewsChange: viewsChange !== null ? parseFloat(viewsChange.toFixed(1)) : null
          }
        };
      })
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `title-iterations-${selectedVideo.id}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  const exportAllToCSV = () => {
    if (videos.length === 0) return;

    let csv = 'Video ID,Video URL,Created,Version,Title,Date,Views,CTR %,Views Change %,CTR Change %,Notes\n';

    videos.forEach(video => {
      video.iterations.forEach((iteration, index) => {
        const prevIteration = index > 0 ? video.iterations[index - 1] : null;
        const ctrChange = prevIteration ? calculateImprovement(prevIteration.ctr, iteration.ctr) : null;
        const viewsChange = prevIteration ? calculateImprovement(prevIteration.views, iteration.views) : null;

        // Escape commas and quotes in text fields
        const escapeCSV = (str) => {
          if (!str) return '';
          str = str.toString();
          if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return `"${str.replace(/"/g, '""')}"`;
          }
          return str;
        };

        csv += `${escapeCSV(video.id)},`;
        csv += `${escapeCSV(video.url)},`;
        csv += `${formatDate(video.createdAt)},`;
        csv += `${index + 1},`;
        csv += `${escapeCSV(iteration.title)},`;
        csv += `${formatDate(iteration.date)},`;
        csv += `${iteration.views || ''},`;
        csv += `${iteration.ctr || ''},`;
        csv += `${viewsChange !== null ? viewsChange.toFixed(1) : ''},`;
        csv += `${ctrChange !== null ? ctrChange.toFixed(1) : ''},`;
        csv += `${escapeCSV(iteration.notes || '')}\n`;
      });
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const timestamp = new Date().toISOString().split('T')[0];
    a.download = `all-title-iterations-${timestamp}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
    setShowBatchExportMenu(false);
  };

  const exportAllToJSON = () => {
    if (videos.length === 0) return;

    const exportData = {
      exportedAt: new Date().toISOString(),
      totalVideos: videos.length,
      totalIterations: videos.reduce((sum, v) => sum + v.iterations.length, 0),
      videos: videos.map(video => ({
        videoId: video.id,
        videoUrl: video.url,
        createdAt: video.createdAt,
        totalIterations: video.iterations.length,
        iterations: video.iterations.map((iteration, index) => {
          const prevIteration = index > 0 ? video.iterations[index - 1] : null;
          const ctrChange = prevIteration ? calculateImprovement(prevIteration.ctr, iteration.ctr) : null;
          const viewsChange = prevIteration ? calculateImprovement(prevIteration.views, iteration.views) : null;

          return {
            version: index + 1,
            title: iteration.title,
            date: iteration.date,
            views: iteration.views,
            ctr: iteration.ctr,
            notes: iteration.notes,
            improvements: {
              ctrChange: ctrChange !== null ? parseFloat(ctrChange.toFixed(1)) : null,
              viewsChange: viewsChange !== null ? parseFloat(viewsChange.toFixed(1)) : null
            }
          };
        })
      }))
    };

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const timestamp = new Date().toISOString().split('T')[0];
    a.download = `all-title-iterations-${timestamp}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
    setShowBatchExportMenu(false);
  };

  const handleImportClick = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const jsonData = JSON.parse(event.target.result);
          
          // Validate and normalize the data
          let parsedData;
          
          // Check if it's batch export format (has videos array)
          if (jsonData.videos && Array.isArray(jsonData.videos)) {
            parsedData = {
              type: 'batch',
              totalVideos: jsonData.totalVideos || jsonData.videos.length,
              totalIterations: jsonData.totalIterations || jsonData.videos.reduce((sum, v) => sum + (v.iterations?.length || 0), 0),
              videos: jsonData.videos.map(v => ({
                id: v.videoId || Date.now().toString() + Math.random(),
                url: v.videoUrl || '',
                createdAt: v.createdAt || new Date().toISOString(),
                iterations: v.iterations.map(it => ({
                  id: Date.now().toString() + Math.random(),
                  title: it.title,
                  date: it.date,
                  views: it.views || null,
                  ctr: it.ctr || null,
                  notes: it.notes || ''
                }))
              }))
            };
          } 
          // Check if it's single-video export format (has videoId and iterations)
          else if (jsonData.videoId && jsonData.iterations && Array.isArray(jsonData.iterations)) {
            parsedData = {
              type: 'single',
              totalVideos: 1,
              totalIterations: jsonData.iterations.length,
              videos: [{
                id: jsonData.videoId || Date.now().toString(),
                url: jsonData.videoUrl || '',
                createdAt: jsonData.createdAt || new Date().toISOString(),
                iterations: jsonData.iterations.map(it => ({
                  id: Date.now().toString() + Math.random(),
                  title: it.title,
                  date: it.date,
                  views: it.views || null,
                  ctr: it.ctr || null,
                  notes: it.notes || ''
                }))
              }]
            };
          } else {
            throw new Error('Invalid file format. Please select a valid Title Iteration Tracker export file.');
          }

          setImportData(parsedData);
          setShowImportModal(true);
        } catch (err) {
          alert('Error reading file: ' + err.message);
        }
      };
      reader.readAsText(file);
    };
    input.click();
  };

  const executeImport = () => {
    if (!importData) return;

    if (importMode === 'replace') {
      // Replace all existing data
      setVideos(importData.videos);
      if (importData.videos.length > 0) {
        setSelectedVideoId(importData.videos[0].id);
      }
    } else {
      // Merge: add new videos, keep existing ones
      const existingIds = new Set(videos.map(v => v.id));
      const newVideos = importData.videos.filter(v => !existingIds.has(v.id));
      const merged = [...videos, ...newVideos];
      setVideos(merged);
      
      // If no video was selected, select first imported video
      if (!selectedVideoId && newVideos.length > 0) {
        setSelectedVideoId(newVideos[0].id);
      }
    }

    setShowImportModal(false);
    setImportData(null);
  };

  const patterns = selectedVideo ? detectPatterns() : [];

  const styles = {
    container: {
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '24px',
      fontFamily: 'Inter, system-ui, sans-serif',
      color: '#E5E5E5',
    },
    header: {
      marginBottom: '32px',
    },
    title: {
      fontSize: '28px',
      fontWeight: '700',
      color: '#FFFFFF',
      marginBottom: '8px',
    },
    subtitle: {
      fontSize: '14px',
      color: '#888',
      lineHeight: '1.6',
    },
    mainGrid: {
      display: 'grid',
      gridTemplateColumns: '300px 1fr',
      gap: '24px',
    },
    sidebar: {
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
    },
    addButton: {
      padding: '12px 16px',
      background: '#B58AF6',
      color: '#000',
      border: 'none',
      borderRadius: '6px',
      fontSize: '14px',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'all 0.2s',
    },
    videoCard: {
      padding: '12px',
      background: '#1B1B1F',
      borderRadius: '6px',
      cursor: 'pointer',
      border: '2px solid transparent',
      transition: 'all 0.2s',
    },
    videoCardSelected: {
      borderColor: '#B58AF6',
    },
    videoCardTitle: {
      fontSize: '14px',
      fontWeight: '600',
      color: '#E5E5E5',
      marginBottom: '6px',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    },
    videoCardMeta: {
      fontSize: '12px',
      color: '#888',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    deleteBtn: {
      background: 'none',
      border: 'none',
      color: '#FF6B6B',
      cursor: 'pointer',
      fontSize: '18px',
      padding: '0 4px',
    },
    mainContent: {
      display: 'flex',
      flexDirection: 'column',
      gap: '24px',
    },
    section: {
      background: '#1B1B1F',
      borderRadius: '8px',
      padding: '20px',
    },
    sectionHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: '16px',
    },
    sectionTitle: {
      fontSize: '18px',
      fontWeight: '700',
      color: '#FFFFFF',
    },
    iterationList: {
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
    },
    iterationCard: {
      background: '#141416',
      borderRadius: '6px',
      padding: '16px',
      borderLeft: '3px solid #B58AF6',
    },
    iterationHeader: {
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: '12px',
    },
    iterationNumber: {
      fontSize: '12px',
      fontWeight: '600',
      color: '#B58AF6',
      background: 'rgba(181, 138, 246, 0.1)',
      padding: '4px 8px',
      borderRadius: '4px',
      marginBottom: '8px',
      display: 'inline-block',
    },
    iterationTitle: {
      fontSize: '16px',
      fontWeight: '600',
      color: '#E5E5E5',
      lineHeight: '1.4',
      marginBottom: '8px',
    },
    iterationMeta: {
      display: 'flex',
      gap: '16px',
      fontSize: '13px',
      color: '#888',
    },
    metricBadge: {
      display: 'flex',
      alignItems: 'center',
      gap: '6px',
    },
    improvement: {
      fontSize: '12px',
      fontWeight: '600',
      padding: '2px 6px',
      borderRadius: '4px',
    },
    improvementPositive: {
      color: '#4ADE80',
      background: 'rgba(74, 222, 128, 0.1)',
    },
    improvementNegative: {
      color: '#FF6B6B',
      background: 'rgba(255, 107, 107, 0.1)',
    },
    diffSection: {
      marginTop: '12px',
      padding: '12px',
      background: 'rgba(181, 138, 246, 0.05)',
      borderRadius: '4px',
      fontSize: '13px',
    },
    diffLabel: {
      fontSize: '12px',
      fontWeight: '600',
      color: '#B58AF6',
      marginBottom: '6px',
    },
    diffItem: {
      padding: '4px 8px',
      borderRadius: '4px',
      display: 'inline-block',
      marginRight: '8px',
      marginBottom: '4px',
      fontSize: '12px',
    },
    added: {
      background: 'rgba(74, 222, 128, 0.15)',
      color: '#4ADE80',
    },
    removed: {
      background: 'rgba(255, 107, 107, 0.15)',
      color: '#FF6B6B',
      textDecoration: 'line-through',
    },
    modal: {
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0, 0, 0, 0.8)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
    },
    modalContent: {
      background: '#1B1B1F',
      borderRadius: '8px',
      padding: '24px',
      maxWidth: '500px',
      width: '90%',
    },
    modalTitle: {
      fontSize: '20px',
      fontWeight: '700',
      color: '#FFFFFF',
      marginBottom: '20px',
    },
    formGroup: {
      marginBottom: '16px',
    },
    label: {
      display: 'block',
      fontSize: '13px',
      fontWeight: '600',
      color: '#B58AF6',
      marginBottom: '6px',
    },
    input: {
      width: '100%',
      padding: '10px 12px',
      background: '#141416',
      border: '1px solid #333',
      borderRadius: '4px',
      color: '#E5E5E5',
      fontSize: '14px',
      fontFamily: 'inherit',
    },
    textarea: {
      width: '100%',
      padding: '10px 12px',
      background: '#141416',
      border: '1px solid #333',
      borderRadius: '4px',
      color: '#E5E5E5',
      fontSize: '14px',
      fontFamily: 'inherit',
      minHeight: '80px',
      resize: 'vertical',
    },
    buttonGroup: {
      display: 'flex',
      gap: '12px',
      marginTop: '20px',
    },
    primaryButton: {
      flex: 1,
      padding: '10px 16px',
      background: '#B58AF6',
      color: '#000',
      border: 'none',
      borderRadius: '6px',
      fontSize: '14px',
      fontWeight: '600',
      cursor: 'pointer',
    },
    secondaryButton: {
      flex: 1,
      padding: '10px 16px',
      background: '#333',
      color: '#E5E5E5',
      border: 'none',
      borderRadius: '6px',
      fontSize: '14px',
      fontWeight: '600',
      cursor: 'pointer',
    },
    emptyState: {
      textAlign: 'center',
      padding: '60px 20px',
      color: '#888',
    },
    emptyIcon: {
      fontSize: '48px',
      marginBottom: '16px',
      opacity: 0.3,
    },
    emptyText: {
      fontSize: '16px',
      marginBottom: '8px',
    },
    notes: {
      fontSize: '13px',
      color: '#888',
      fontStyle: 'italic',
      marginTop: '8px',
    },
    patternCard: {
      background: '#141416',
      borderRadius: '6px',
      padding: '16px',
      marginBottom: '12px',
    },
    patternHeader: {
      fontSize: '14px',
      fontWeight: '600',
      color: '#B58AF6',
      marginBottom: '12px',
    },
    patternMetrics: {
      display: 'flex',
      gap: '16px',
      marginBottom: '12px',
      fontSize: '13px',
    },
    exportContainer: {
      position: 'relative',
      display: 'inline-block',
    },
    exportButton: {
      padding: '8px 16px',
      fontSize: '13px',
      background: '#333',
      color: '#E5E5E5',
      border: 'none',
      borderRadius: '6px',
      fontWeight: '600',
      cursor: 'pointer',
      transition: 'all 0.2s',
    },
    exportMenu: {
      position: 'absolute',
      top: '100%',
      right: 0,
      marginTop: '4px',
      background: '#1B1B1F',
      border: '1px solid #333',
      borderRadius: '6px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
      zIndex: 100,
      minWidth: '150px',
    },
    exportMenuItem: {
      padding: '10px 16px',
      fontSize: '13px',
      color: '#E5E5E5',
      cursor: 'pointer',
      transition: 'background 0.2s',
      borderBottom: '1px solid #333',
    },
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h2 style={styles.title}>📊 Title Iteration Tracker</h2>
        <p style={styles.subtitle}>
          Track how your titles evolve over time. See what changes improved performance and detect patterns in your successful iterations.
        </p>
      </div>

      {videos.length === 0 ? (
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>📝</div>
          <div style={styles.emptyText}>No videos tracked yet</div>
          <p style={{ fontSize: '14px', color: '#666', marginBottom: '20px' }}>
            Start tracking title changes to learn what works
          </p>
          <button style={styles.addButton} onClick={() => setShowAddVideo(true)}>
            + Add Your First Video
          </button>
        </div>
      ) : (
        <div style={styles.mainGrid}>
          {/* Sidebar - Video List */}
          <div style={styles.sidebar}>
            <button style={styles.addButton} onClick={() => setShowAddVideo(true)}>
              + Add Video
            </button>
            <div style={styles.exportContainer}>
              <button
                style={{
                  ...styles.exportButton,
                  width: '100%',
                  padding: '10px 16px',
                  fontSize: '14px',
                }}
                onClick={() => setShowBatchExportMenu(!showBatchExportMenu)}
              >
                📥 Export All Videos
              </button>
              {showBatchExportMenu && (
                <div style={styles.exportMenu}>
                  <div
                    style={styles.exportMenuItem}
                    onClick={exportAllToCSV}
                    onMouseEnter={(e) => e.target.style.background = '#333'}
                    onMouseLeave={(e) => e.target.style.background = 'transparent'}
                  >
                    📊 Export All as CSV
                  </div>
                  <div
                    style={{ ...styles.exportMenuItem, borderBottom: 'none' }}
                    onClick={exportAllToJSON}
                    onMouseEnter={(e) => e.target.style.background = '#333'}
                    onMouseLeave={(e) => e.target.style.background = 'transparent'}
                  >
                    📄 Export All as JSON
                  </div>
                </div>
              )}
            </div>
            <button
              style={{
                ...styles.exportButton,
                width: '100%',
                padding: '10px 16px',
                fontSize: '14px',
                marginTop: '12px',
                background: '#2A5A2A',
              }}
              onClick={handleImportClick}
            >
              📤 Import from JSON
            </button>
            {videos.map(video => (
              <div
                key={video.id}
                style={{
                  ...styles.videoCard,
                  ...(selectedVideoId === video.id ? styles.videoCardSelected : {})
                }}
                onClick={() => setSelectedVideoId(video.id)}
              >
                <div style={styles.videoCardTitle}>{video.iterations[0].title}</div>
                <div style={styles.videoCardMeta}>
                  <span>{video.iterations.length} version{video.iterations.length !== 1 ? 's' : ''}</span>
                  <button
                    style={styles.deleteBtn}
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteVideo(video.id);
                    }}
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Main Content */}
          <div style={styles.mainContent}>
            {selectedVideo && (
              <>
                {/* Iterations Timeline */}
                <div style={styles.section}>
                  <div style={styles.sectionHeader}>
                    <h3 style={styles.sectionTitle}>Version History</h3>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <div style={styles.exportContainer}>
                        <button
                          style={styles.exportButton}
                          onClick={() => setShowExportMenu(!showExportMenu)}
                        >
                          📥 Export
                        </button>
                        {showExportMenu && (
                          <div style={styles.exportMenu}>
                            <div
                              style={styles.exportMenuItem}
                              onClick={exportToCSV}
                              onMouseEnter={(e) => e.target.style.background = '#333'}
                              onMouseLeave={(e) => e.target.style.background = 'transparent'}
                            >
                              📊 Export CSV
                            </div>
                            <div
                              style={{ ...styles.exportMenuItem, borderBottom: 'none' }}
                              onClick={exportToJSON}
                              onMouseEnter={(e) => e.target.style.background = '#333'}
                              onMouseLeave={(e) => e.target.style.background = 'transparent'}
                            >
                              📄 Export JSON
                            </div>
                          </div>
                        )}
                      </div>
                      <button
                        style={{ ...styles.addButton, padding: '8px 16px', fontSize: '13px' }}
                        onClick={() => setShowAddIteration(true)}
                      >
                        + Add Version
                      </button>
                    </div>
                  </div>

                  {/* Performance Trend Chart */}
                  {selectedVideo.iterations.length >= 2 && (
                    <div style={{ marginBottom: '24px' }}>
                      <PerformanceTrendChart iterations={selectedVideo.iterations} />
                    </div>
                  )}

                  <div style={styles.iterationList}>
                    {selectedVideo.iterations.map((iteration, index) => {
                      const prevIteration = index > 0 ? selectedVideo.iterations[index - 1] : null;
                      const diff = prevIteration ? calculateDiff(prevIteration.title, iteration.title) : null;
                      const ctrChange = prevIteration ? calculateImprovement(prevIteration.ctr, iteration.ctr) : null;
                      const viewsChange = prevIteration ? calculateImprovement(prevIteration.views, iteration.views) : null;

                      return (
                        <div key={iteration.id} style={styles.iterationCard}>
                          <div style={styles.iterationHeader}>
                            <div style={{ flex: 1 }}>
                              <span style={styles.iterationNumber}>Version {index + 1}</span>
                              <div style={styles.iterationTitle}>{iteration.title}</div>
                              <div style={styles.iterationMeta}>
                                <span>{formatDate(iteration.date)}</span>
                                {iteration.views && (
                                  <div style={styles.metricBadge}>
                                    👁️ {formatNumber(iteration.views)}
                                    {viewsChange !== null && (
                                      <span
                                        style={{
                                          ...styles.improvement,
                                          ...(viewsChange >= 0 ? styles.improvementPositive : styles.improvementNegative)
                                        }}
                                      >
                                        {viewsChange >= 0 ? '+' : ''}{viewsChange.toFixed(1)}%
                                      </span>
                                    )}
                                  </div>
                                )}
                                {iteration.ctr && (
                                  <div style={styles.metricBadge}>
                                    🎯 {iteration.ctr.toFixed(1)}%
                                    {ctrChange !== null && (
                                      <span
                                        style={{
                                          ...styles.improvement,
                                          ...(ctrChange >= 0 ? styles.improvementPositive : styles.improvementNegative)
                                        }}
                                      >
                                        {ctrChange >= 0 ? '+' : ''}{ctrChange.toFixed(1)}%
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                              {iteration.notes && <div style={styles.notes}>"{iteration.notes}"</div>}
                            </div>
                            {index > 0 && (
                              <button
                                style={styles.deleteBtn}
                                onClick={() => deleteIteration(iteration.id)}
                              >
                                ×
                              </button>
                            )}
                          </div>

                          {diff && (diff.added.length > 0 || diff.removed.length > 0) && (
                            <div style={styles.diffSection}>
                              <div style={styles.diffLabel}>Changes from previous version:</div>
                              {diff.removed.length > 0 && (
                                <div style={{ marginBottom: '8px' }}>
                                  {diff.removed.map((word, i) => (
                                    <span key={i} style={styles.removed}>{word}</span>
                                  ))}
                                </div>
                              )}
                              {diff.added.length > 0 && (
                                <div>
                                  {diff.added.map((word, i) => (
                                    <span key={i} style={styles.added}>{word}</span>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Patterns Detected */}
                {patterns.length > 0 && (
                  <div style={styles.section}>
                    <h3 style={styles.sectionTitle}>Patterns Detected</h3>
                    {patterns.map((pattern, index) => (
                      <div key={index} style={styles.patternCard}>
                        <div style={styles.patternHeader}>
                          Version {pattern.from + 1} → Version {pattern.to + 1}
                        </div>
                        <div style={styles.patternMetrics}>
                          {pattern.ctrChange !== null && (
                            <span>
                              CTR: <strong style={{ color: pattern.ctrChange >= 0 ? '#4ADE80' : '#FF6B6B' }}>
                                {pattern.ctrChange >= 0 ? '+' : ''}{pattern.ctrChange.toFixed(1)}%
                              </strong>
                            </span>
                          )}
                          {pattern.viewsChange !== null && (
                            <span>
                              Views: <strong style={{ color: pattern.viewsChange >= 0 ? '#4ADE80' : '#FF6B6B' }}>
                                {pattern.viewsChange >= 0 ? '+' : ''}{pattern.viewsChange.toFixed(1)}%
                              </strong>
                            </span>
                          )}
                        </div>
                        {pattern.diff.added.length > 0 && (
                          <div style={{ fontSize: '13px', marginBottom: '6px' }}>
                            <strong style={{ color: '#4ADE80' }}>Added:</strong>{' '}
                            {pattern.diff.added.join(', ')}
                          </div>
                        )}
                        {pattern.diff.removed.length > 0 && (
                          <div style={{ fontSize: '13px' }}>
                            <strong style={{ color: '#FF6B6B' }}>Removed:</strong>{' '}
                            {pattern.diff.removed.join(', ')}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Add Video Modal */}
      {showAddVideo && (
        <div style={styles.modal} onClick={() => setShowAddVideo(false)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h3 style={styles.modalTitle}>Add New Video</h3>
            <div style={styles.formGroup}>
              <label style={styles.label}>Initial Title *</label>
              <input
                type="text"
                style={styles.input}
                value={newVideoTitle}
                onChange={(e) => setNewVideoTitle(e.target.value)}
                placeholder="Enter the current title"
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Video URL (optional)</label>
              <input
                type="text"
                style={styles.input}
                value={newVideoUrl}
                onChange={(e) => setNewVideoUrl(e.target.value)}
                placeholder="https://youtube.com/watch?v=..."
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Initial Views (optional)</label>
              <input
                type="number"
                style={styles.input}
                value={initialViews}
                onChange={(e) => setInitialViews(e.target.value)}
                placeholder="e.g., 15000"
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Initial CTR % (optional)</label>
              <input
                type="number"
                step="0.1"
                style={styles.input}
                value={initialCTR}
                onChange={(e) => setInitialCTR(e.target.value)}
                placeholder="e.g., 8.5"
              />
            </div>
            <div style={styles.buttonGroup}>
              <button style={styles.secondaryButton} onClick={() => setShowAddVideo(false)}>
                Cancel
              </button>
              <button style={styles.primaryButton} onClick={addVideo}>
                Add Video
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Iteration Modal */}
      {showAddIteration && (
        <div style={styles.modal} onClick={() => setShowAddIteration(false)}>
          <div style={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h3 style={styles.modalTitle}>Add New Version</h3>
            <div style={styles.formGroup}>
              <label style={styles.label}>New Title *</label>
              <textarea
                style={styles.textarea}
                value={iterationTitle}
                onChange={(e) => setIterationTitle(e.target.value)}
                placeholder="Enter the updated title"
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Views (optional)</label>
              <input
                type="number"
                style={styles.input}
                value={iterationViews}
                onChange={(e) => setIterationViews(e.target.value)}
                placeholder="Total views at time of change"
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>CTR % (optional)</label>
              <input
                type="number"
                step="0.1"
                style={styles.input}
                value={iterationCTR}
                onChange={(e) => setIterationCTR(e.target.value)}
                placeholder="e.g., 9.2"
              />
            </div>
            <div style={styles.formGroup}>
              <label style={styles.label}>Notes (optional)</label>
              <textarea
                style={styles.textarea}
                value={iterationNotes}
                onChange={(e) => setIterationNotes(e.target.value)}
                placeholder="Why did you change the title? What were you testing?"
              />
            </div>
            <div style={styles.buttonGroup}>
              <button style={styles.secondaryButton} onClick={() => setShowAddIteration(false)}>
                Cancel
              </button>
              <button style={styles.primaryButton} onClick={addIteration}>
                Add Version
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {showImportModal && importData && (
        <div style={styles.modal} onClick={() => setShowImportModal(false)}>
          <div style={{ ...styles.modalContent, maxWidth: '600px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={styles.modalTitle}>Import Title Iterations</h3>
            
            <div style={{ marginBottom: '24px', padding: '16px', background: '#1B1B1F', borderRadius: '6px', border: '1px solid #333' }}>
              <div style={{ fontSize: '14px', color: '#888', marginBottom: '12px' }}>
                File contains:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                <div style={{ padding: '12px', background: '#141416', borderRadius: '4px' }}>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: '#B58AF6' }}>
                    {importData.totalVideos}
                  </div>
                  <div style={{ fontSize: '13px', color: '#888' }}>
                    Video{importData.totalVideos !== 1 ? 's' : ''}
                  </div>
                </div>
                <div style={{ padding: '12px', background: '#141416', borderRadius: '4px' }}>
                  <div style={{ fontSize: '24px', fontWeight: '700', color: '#B58AF6' }}>
                    {importData.totalIterations}
                  </div>
                  <div style={{ fontSize: '13px', color: '#888' }}>
                    Total Iteration{importData.totalIterations !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ marginBottom: '24px' }}>
              <div style={{ fontSize: '14px', fontWeight: '600', color: '#E5E5E5', marginBottom: '12px' }}>
                Import Mode
              </div>
              <div style={{ display: 'flex', gap: '12px' }}>
                <button
                  style={{
                    flex: 1,
                    padding: '12px',
                    background: importMode === 'merge' ? '#B58AF6' : '#333',
                    color: importMode === 'merge' ? '#000' : '#E5E5E5',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onClick={() => setImportMode('merge')}
                >
                  🔀 Merge
                </button>
                <button
                  style={{
                    flex: 1,
                    padding: '12px',
                    background: importMode === 'replace' ? '#B58AF6' : '#333',
                    color: importMode === 'replace' ? '#000' : '#E5E5E5',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onClick={() => setImportMode('replace')}
                >
                  🔄 Replace
                </button>
              </div>
              <div style={{ fontSize: '13px', color: '#888', marginTop: '8px' }}>
                {importMode === 'merge' 
                  ? '✓ Add imported videos to your existing data (safe, recommended)'
                  : '⚠️ Delete all existing data and replace with imported data'
                }
              </div>
            </div>

            {importMode === 'replace' && videos.length > 0 && (
              <div style={{ 
                padding: '12px', 
                background: '#3A2020', 
                border: '1px solid #FF6B6B', 
                borderRadius: '6px', 
                marginBottom: '24px',
                fontSize: '13px',
                color: '#FFB8B8'
              }}>
                ⚠️ Warning: This will permanently delete your {videos.length} existing video{videos.length !== 1 ? 's' : ''} and {videos.reduce((sum, v) => sum + v.iterations.length, 0)} iteration{videos.reduce((sum, v) => sum + v.iterations.length, 0) !== 1 ? 's' : ''}
              </div>
            )}

            <div style={styles.buttonGroup}>
              <button style={styles.secondaryButton} onClick={() => setShowImportModal(false)}>
                Cancel
              </button>
              <button style={styles.primaryButton} onClick={executeImport}>
                {importMode === 'merge' ? 'Import & Merge' : 'Replace All Data'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TitleIterationTracker;
