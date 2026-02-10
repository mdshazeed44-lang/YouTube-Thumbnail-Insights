import React, { useState, useEffect, useRef } from 'react';

const BookmarkButton = ({ videoId, videoData = {} }) => {
  const [collections, setCollections] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [savedIn, setSavedIn] = useState([]);
  const dropdownRef = useRef(null);

  useEffect(() => {
    loadCollections();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
        setShowNewForm(false);
      }
    };

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showDropdown]);

  const loadCollections = async () => {
    try {
      const response = await fetch('/api/collections');
      const data = await response.json();
      setCollections(data.collections || []);
    } catch (error) {
      console.error('Failed to load collections:', error);
    }
  };

  const handleAddToCollection = async (collectionId) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/collections/${collectionId}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          video_id: videoId,
        }),
      });

      if (response.ok) {
        setSavedIn([...savedIn, collectionId]);
        setTimeout(() => {
          setShowDropdown(false);
        }, 500);
      } else {
        const error = await response.json();
        if (error.error.includes('already in')) {
          alert('Already in this collection');
        }
      }
    } catch (error) {
      console.error('Failed to add to collection:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;

    setLoading(true);
    try {
      const response = await fetch('/api/collections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCollectionName }),
      });

      if (response.ok) {
        const newCollection = await response.json();
        setCollections([newCollection, ...collections]);
        setNewCollectionName('');
        setShowNewForm(false);
        // Auto-add to the new collection
        await handleAddToCollection(newCollection.id);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to create collection');
      }
    } catch (error) {
      console.error('Failed to create collection:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'relative', display: 'inline-block' }} ref={dropdownRef}>
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        style={{
          background: savedIn.length > 0 ? 'var(--accent)' : 'var(--bg-elevated)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-pill)',
          padding: '4px 8px',
          cursor: 'pointer',
          fontSize: '16px',
          lineHeight: 1,
          transition: 'all 150ms ease',
        }}
        title="Bookmark to collection"
      >
        {savedIn.length > 0 ? '🔖' : '📑'}
      </button>

      {showDropdown && (
        <div style={{
          position: 'absolute',
          top: '100%',
          right: 0,
          marginTop: '4px',
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-card)',
          padding: '8px',
          minWidth: '200px',
          maxHeight: '300px',
          overflowY: 'auto',
          boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          zIndex: 1000,
        }}>
          <div style={{
            fontSize: '12px',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            marginBottom: '8px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
          }}>
            Add to Collection
          </div>

          {collections.length === 0 && !showNewForm && (
            <div style={{
              fontSize: '13px',
              color: 'var(--text-muted)',
              fontStyle: 'italic',
              marginBottom: '8px',
            }}>
              No collections yet
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginBottom: '8px' }}>
            {collections.map(collection => (
              <button
                key={collection.id}
                onClick={() => handleAddToCollection(collection.id)}
                disabled={loading}
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-badge)',
                  padding: '8px 10px',
                  cursor: loading ? 'wait' : 'pointer',
                  fontSize: '13px',
                  color: 'var(--text-primary)',
                  textAlign: 'left',
                  transition: 'all 150ms ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--bg-card-hover)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'var(--bg-card)';
                }}
              >
                <div style={{ fontWeight: 600 }}>{collection.name}</div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {collection.item_count} items
                </div>
              </button>
            ))}
          </div>

          {!showNewForm ? (
            <button
              onClick={() => setShowNewForm(true)}
              style={{
                width: '100%',
                background: 'var(--accent)',
                border: 'none',
                borderRadius: 'var(--radius-badge)',
                padding: '8px',
                cursor: 'pointer',
                fontSize: '13px',
                fontWeight: 600,
                color: 'var(--text-primary)',
                transition: 'opacity 150ms ease',
              }}
              onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
              onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
            >
              + Create New
            </button>
          ) : (
            <form onSubmit={handleCreateCollection} style={{ marginTop: '8px' }}>
              <input
                type="text"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                placeholder="Collection name..."
                autoFocus
                style={{
                  width: '100%',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-badge)',
                  padding: '8px',
                  fontSize: '13px',
                  color: 'var(--text-primary)',
                  marginBottom: '4px',
                }}
              />
              <div style={{ display: 'flex', gap: '4px' }}>
                <button
                  type="submit"
                  disabled={!newCollectionName.trim() || loading}
                  style={{
                    flex: 1,
                    background: 'var(--success)',
                    border: 'none',
                    borderRadius: 'var(--radius-badge)',
                    padding: '6px',
                    cursor: newCollectionName.trim() && !loading ? 'pointer' : 'not-allowed',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                    opacity: newCollectionName.trim() ? 1 : 0.5,
                  }}
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNewForm(false);
                    setNewCollectionName('');
                  }}
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-badge)',
                    padding: '6px 12px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: 'var(--text-secondary)',
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

export default BookmarkButton;
