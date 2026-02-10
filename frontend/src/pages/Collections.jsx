import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { formatViews, timeAgo } from '../utils/format';
import OutlierCard from '../components/OutlierCard';

const Collections = () => {
  const navigate = useNavigate();
  const { collectionId } = useParams();
  const [collections, setCollections] = useState([]);
  const [selectedCollection, setSelectedCollection] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingNotes, setEditingNotes] = useState(null);
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    loadCollections();
  }, []);

  useEffect(() => {
    if (collectionId) {
      loadCollectionItems(collectionId);
    }
  }, [collectionId]);

  const loadCollections = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/collections');
      const data = await response.json();
      setCollections(data.collections || []);
    } catch (error) {
      console.error('Failed to load collections:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadCollectionItems = async (id) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/collections/${id}/items`);
      const data = await response.json();
      setItems(data.items || []);
      const collection = collections.find(c => c.id === parseInt(id));
      setSelectedCollection(collection);
    } catch (error) {
      console.error('Failed to load collection items:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteCollection = async (id) => {
    if (!confirm('Are you sure you want to delete this collection?')) return;

    try {
      const response = await fetch(`/api/collections/${id}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setCollections(collections.filter(c => c.id !== id));
        if (selectedCollection?.id === id) {
          navigate('/collections');
          setSelectedCollection(null);
          setItems([]);
        }
      }
    } catch (error) {
      console.error('Failed to delete collection:', error);
    }
  };

  const handleRemoveItem = async (collectionId, videoId) => {
    try {
      const response = await fetch(`/api/collections/${collectionId}/items/${videoId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setItems(items.filter(item => item.video_id !== videoId));
      }
    } catch (error) {
      console.error('Failed to remove item:', error);
    }
  };

  const handleUpdateNotes = async (collectionId, videoId) => {
    try {
      const response = await fetch(`/api/collections/${collectionId}/items/${videoId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: noteText }),
      });

      if (response.ok) {
        setItems(items.map(item => 
          item.video_id === videoId ? { ...item, notes: noteText } : item
        ));
        setEditingNotes(null);
        setNoteText('');
      }
    } catch (error) {
      console.error('Failed to update notes:', error);
    }
  };

  const handleExport = async (collectionId) => {
    window.open(`/api/collections/export/${collectionId}`, '_blank');
  };

  if (loading && collections.length === 0) {
    return (
      <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        Loading collections...
      </div>
    );
  }

  // Collection detail view
  if (collectionId && selectedCollection) {
    return (
      <div>
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <button
            onClick={() => {
              navigate('/collections');
              setSelectedCollection(null);
              setItems([]);
            }}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--accent)',
              cursor: 'pointer',
              fontSize: '14px',
              marginBottom: '12px',
              padding: 0,
            }}
          >
            ← Back to Collections
          </button>
          
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h1 style={{ margin: 0, marginBottom: '8px' }}>
                🔖 {selectedCollection.name}
              </h1>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
                {items.length} saved videos
              </p>
            </div>
            
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => handleExport(selectedCollection.id)}
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-button)',
                  padding: '10px 16px',
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  transition: 'all 150ms ease',
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'var(--bg-elevated)'}
              >
                📥 Export CSV
              </button>
              
              <button
                onClick={() => handleDeleteCollection(selectedCollection.id)}
                style={{
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-button)',
                  padding: '10px 16px',
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--danger)',
                  cursor: 'pointer',
                  transition: 'all 150ms ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--danger)';
                  e.currentTarget.style.color = 'var(--text-primary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'var(--bg-elevated)';
                  e.currentTarget.style.color = 'var(--danger)';
                }}
              >
                🗑️ Delete
              </button>
            </div>
          </div>
        </div>

        {/* Items */}
        {items.length === 0 ? (
          <div style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-card)',
            padding: '48px',
            textAlign: 'center',
          }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>📑</div>
            <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
              No videos yet
            </div>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
              Add videos to this collection by clicking the bookmark icon on any video
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {items.map((item) => (
              <div
                key={item.item_id}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-card)',
                  padding: 'var(--padding-card)',
                }}
              >
                {/* Video Info */}
                <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                  <img
                    src={item.thumbnail_url}
                    alt={item.title}
                    style={{
                      width: '160px',
                      height: '90px',
                      borderRadius: 'var(--radius-badge)',
                      objectFit: 'cover',
                    }}
                  />
                  
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3 style={{
                      margin: '0 0 8px 0',
                      fontSize: '16px',
                      fontWeight: 700,
                      color: 'var(--text-primary)',
                      lineHeight: 1.4,
                    }}>
                      {item.title}
                    </h3>
                    
                    <div style={{
                      fontSize: '13px',
                      color: 'var(--text-secondary)',
                      marginBottom: '4px',
                    }}>
                      {item.channel_name}
                    </div>
                    
                    <div style={{
                      fontSize: '13px',
                      color: 'var(--text-muted)',
                      fontFamily: 'var(--font-mono)',
                    }}>
                      {formatViews(item.views)} views · {item.multiplier?.toFixed(1)}× multiplier
                      {item.punch_score && item.punch_score >= 2 && (
                        <span> · 🥊 {item.punch_score.toFixed(1)}× punch</span>
                      )}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => handleRemoveItem(selectedCollection.id, item.video_id)}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      fontSize: '20px',
                      padding: '4px',
                      lineHeight: 1,
                    }}
                    title="Remove from collection"
                  >
                    ×
                  </button>
                </div>

                {/* Notes */}
                <div>
                  {editingNotes === item.video_id ? (
                    <div>
                      <textarea
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Add notes about this video..."
                        style={{
                          width: '100%',
                          minHeight: '60px',
                          background: 'var(--bg-elevated)',
                          border: '1px solid var(--border-default)',
                          borderRadius: 'var(--radius-badge)',
                          padding: '8px',
                          fontSize: '13px',
                          color: 'var(--text-primary)',
                          marginBottom: '8px',
                          fontFamily: 'inherit',
                          resize: 'vertical',
                        }}
                      />
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => handleUpdateNotes(selectedCollection.id, item.video_id)}
                          style={{
                            background: 'var(--success)',
                            border: 'none',
                            borderRadius: 'var(--radius-badge)',
                            padding: '6px 12px',
                            fontSize: '13px',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                          }}
                        >
                          Save
                        </button>
                        <button
                          onClick={() => {
                            setEditingNotes(null);
                            setNoteText('');
                          }}
                          style={{
                            background: 'var(--bg-elevated)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-badge)',
                            padding: '6px 12px',
                            fontSize: '13px',
                            color: 'var(--text-secondary)',
                            cursor: 'pointer',
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => {
                        setEditingNotes(item.video_id);
                        setNoteText(item.notes || '');
                      }}
                      style={{
                        fontSize: '13px',
                        color: item.notes ? 'var(--text-secondary)' : 'var(--text-muted)',
                        fontStyle: item.notes ? 'normal' : 'italic',
                        cursor: 'pointer',
                        padding: '8px',
                        background: 'var(--bg-elevated)',
                        borderRadius: 'var(--radius-badge)',
                        border: '1px solid transparent',
                        transition: 'border-color 150ms ease',
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.borderColor = 'var(--border-default)'}
                      onMouseLeave={(e) => e.currentTarget.style.borderColor = 'transparent'}
                    >
                      {item.notes || 'Click to add notes...'}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Collections grid view
  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ margin: 0, marginBottom: '8px' }}>
          📚 Collections
        </h1>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>
          Organize and save your favorite viral videos
        </p>
      </div>

      {/* Collections Grid */}
      {collections.length === 0 ? (
        <div style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-card)',
          padding: '48px',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📚</div>
          <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
            No collections yet
          </div>
          <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            Create your first collection by clicking the bookmark icon on any video
          </div>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '16px',
        }}>
          {collections.map((collection) => (
            <div
              key={collection.id}
              onClick={() => navigate(`/collections/${collection.id}`)}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-card)',
                padding: 'var(--padding-card)',
                cursor: 'pointer',
                transition: 'all 150ms ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--bg-card-hover)';
                e.currentTarget.style.transform = 'translateY(-2px)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'var(--bg-card)';
                e.currentTarget.style.transform = 'translateY(0)';
              }}
            >
              <div style={{
                fontSize: '32px',
                marginBottom: '12px',
              }}>
                🔖
              </div>
              
              <h3 style={{
                margin: '0 0 8px 0',
                fontSize: '18px',
                fontWeight: 700,
                color: 'var(--text-primary)',
              }}>
                {collection.name}
              </h3>
              
              <div style={{
                fontSize: '13px',
                color: 'var(--text-secondary)',
                marginBottom: '4px',
              }}>
                {collection.item_count} videos
              </div>
              
              <div style={{
                fontSize: '12px',
                color: 'var(--text-muted)',
              }}>
                {collection.last_added ? `Updated ${timeAgo(collection.last_added)}` : 'No items yet'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Collections;
