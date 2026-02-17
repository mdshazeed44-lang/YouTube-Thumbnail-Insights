#!/usr/bin/env python3
import re
import os
from pathlib import Path

# Video metadata
videos = {
    "L9CO1FcRHCM": {
        "title": "The New Rules of YouTube (2025)",
        "creator": "Colin and Samir",
        "date": "2025-04-09",
        "url": "https://www.youtube.com/watch?v=L9CO1FcRHCM",
        "topics": ["youtube algorithm", "paddy galloway", "packaging", "strategy"]
    },
    "iQtpY1_SKuU": {
        "title": "Jenny Hoyos Breaks Down Her 8,000,000 Subscribers Strategy",
        "creator": "1of10 Podcast / Jenny Hoyos",
        "date": "2025-03-19",
        "url": "https://www.youtube.com/watch?v=iQtpY1_SKuU",
        "topics": ["growth strategy", "algorithm", "jenny hoyos"]
    },
    "C6E6KvjcijQ": {
        "title": "How to Grow on YouTube in 2026 — Derral Eves' Playbook",
        "creator": "Derral Eves",
        "date": "2026-02-09",
        "url": "https://www.youtube.com/watch?v=C6E6KvjcijQ",
        "topics": ["algorithm", "growth strategy", "derral eves", "CTR"]
    },
    "EtZdUxh426A": {
        "title": "@ColinandSamir share the 5 trends shaping YouTube's future",
        "creator": "Colin and Samir / YouTube",
        "date": "2026-01-10",
        "url": "https://www.youtube.com/watch?v=EtZdUxh426A",
        "topics": ["trends", "future of youtube", "strategy"]
    },
    "h-8C3bntQRo": {
        "title": "YouTube Masterclass 2025 with MrBeast, MKBHD & Casey Neistat",
        "creator": "Jon Youshaei / MrBeast",
        "date": "2025-04-03",
        "url": "https://www.youtube.com/watch?v=h-8C3bntQRo",
        "topics": ["mrbeast", "strategy", "packaging", "masterclass"]
    },
    "635ZL8nTsD8": {
        "title": "The YouTube Hook Formula That Actually Works",
        "creator": "Dave Jeltema",
        "date": "2025-04-10",
        "url": "https://www.youtube.com/watch?v=635ZL8nTsD8",
        "topics": ["hooks", "retention", "first 30 seconds", "formulas"]
    },
    "fLDrB_wmbNE": {
        "title": "The YouTube Strategy Dominating in 2026",
        "creator": "vidIQ",
        "date": "2026-02-16",
        "url": "https://www.youtube.com/watch?v=fLDrB_wmbNE",
        "topics": ["strategy", "2026", "algorithm", "vidiq"]
    },
    "H5sPxI4XB6E": {
        "title": "Uncovering Mr Beast & Paddy Galloway Techniques",
        "creator": "Paddy Galloway / MrBeast",
        "date": "2025-10-12",
        "url": "https://www.youtube.com/watch?v=H5sPxI4XB6E",
        "topics": ["mrbeast", "paddy galloway", "techniques", "outliers"]
    },
    "AGTELJq07eM": {
        "title": "How He Built A $500k/Month YouTube Business | Ed Lawrence",
        "creator": "Ed Lawrence / Film Booth",
        "date": "2025-12-29",
        "url": "https://www.youtube.com/watch?v=AGTELJq07eM",
        "topics": ["ed lawrence", "film booth", "monetization", "packaging"]
    }
}

def clean_vtt_text(vtt_content):
    """Convert VTT to plain text, removing timestamps and formatting"""
    lines = vtt_content.split('\n')
    text_lines = []
    
    for line in lines:
        # Skip WEBVTT header and empty lines
        if line.strip() == '' or line.startswith('WEBVTT') or line.startswith('Kind:') or line.startswith('Language:'):
            continue
        # Skip timestamp lines (contains -->)
        if '-->' in line:
            continue
        # Skip cue identifiers (pure numbers)
        if line.strip().isdigit():
            continue
        # Skip lines with just timestamps
        if re.match(r'^\d{2}:\d{2}:\d{2}\.\d{3}$', line.strip()):
            continue
        
        # Clean up text
        text = line.strip()
        # Remove VTT formatting tags
        text = re.sub(r'<[^>]+>', '', text)
        # Remove duplicate spaces
        text = re.sub(r'\s+', ' ', text)
        
        if text:
            text_lines.append(text)
    
    # Join and clean up
    full_text = ' '.join(text_lines)
    # Fix common caption issues
    full_text = re.sub(r'\s+', ' ', full_text)
    full_text = full_text.replace('&nbsp;', ' ')
    
    return full_text.strip()

def create_filename(video_id):
    """Create a clean filename from video data"""
    video = videos[video_id]
    creator_short = video['creator'].split('/')[0].strip().replace(' ', '-').replace('&', 'and').lower()
    # Get first topic as main topic
    topic_short = video['topics'][0].replace(' ', '-')
    return f"{creator_short}-{topic_short}.md"

# Process all VTT files
transcripts_dir = Path('/Users/deavidcarbutt/clawd/youtube-title-analyzer/knowledge-base/transcripts')

for video_id, meta in videos.items():
    vtt_file = transcripts_dir / f"{video_id}.en.vtt"
    
    if not vtt_file.exists():
        print(f"Skipping {video_id} - VTT file not found")
        continue
    
    # Read VTT file
    with open(vtt_file, 'r', encoding='utf-8') as f:
        vtt_content = f.read()
    
    # Convert to text
    text = clean_vtt_text(vtt_content)
    
    # Create markdown with front matter
    filename = create_filename(video_id)
    output_file = transcripts_dir / filename
    
    markdown = f"""---
title: "{meta['title']}"
creator: "{meta['creator']}"
url: {meta['url']}
date: {meta['date']}
type: video
topics: {meta['topics']}
---

# {meta['title']}

**Creator:** {meta['creator']}  
**Date:** {meta['date']}  
**URL:** {meta['url']}

## Transcript

{text}
"""
    
    with open(output_file, 'w', encoding='utf-8') as f:
        f.write(markdown)
    
    print(f"✓ Created {filename}")

print("\nConversion complete!")
