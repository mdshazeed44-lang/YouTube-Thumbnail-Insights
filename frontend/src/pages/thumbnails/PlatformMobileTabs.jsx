import React from 'react'
import { sectionTitle, quoteBox, sourceTag, statBox, statNum, statLabel, tipCard, tipTitle, tipText, checkItem, sizeDemo } from './platformGuideStyles'

export function MobileTab() {
  return (
    <>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 24 }}>
        <div style={statBox}><p style={statNum}>70%</p><p style={statLabel}>Views from mobile</p></div>
        <div style={statBox}><p style={statNum}>120px</p><p style={statLabel}>Thumbnail width in feed</p></div>
        <div style={statBox}><p style={statNum}>≤3</p><p style={statLabel}>Words max readable</p></div>
      </div>

      <div style={quoteBox}>
        "What looks great on your 27" monitor might be unreadable on a phone."
        <div style={sourceTag}>— vidIQ Thumbnail Masterclass</div>
      </div>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>📐 Size Reality Check</h3>
      <p style={{ fontSize: 13, color: '#B0B0BA', marginBottom: 16 }}>
        Your thumbnail displays at roughly 120-160px wide on mobile feeds. Here's what that looks like:
      </p>
      <div style={{ display: 'flex', gap: 20, alignItems: 'flex-end', marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={sizeDemo(160, 90)}>160×90</div>
          <span style={{ fontSize: 11, color: '#5A5A64' }}>Mobile feed</span>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={sizeDemo(246, 138)}>246×138</div>
          <span style={{ fontSize: 11, color: '#5A5A64' }}>Mobile suggested</span>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div style={sizeDemo(360, 202)}>360×202</div>
          <span style={{ fontSize: 11, color: '#5A5A64' }}>Desktop feed</span>
        </div>
      </div>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>✅ Mobile Design Rules</h3>
      {[
        'Text must be readable at 120px width — if you squint, it fails',
        'Maximum 3 words of text — every extra word reduces readability exponentially',
        'Remove any detail that becomes invisible at small size',
        'High contrast is non-negotiable — subtle gradients disappear',
        'Test EVERY thumbnail on your phone before publishing',
        'Faces should take up at least 40% of the frame to read expressions',
        'Simple backgrounds only — complex scenes become noise at mobile size',
      ].map((t, i) => (
        <div key={i} style={checkItem}>
          <span style={{ color: '#22c55e' }}>✓</span>
          <span>{t}</span>
        </div>
      ))}

      <div style={{ ...tipCard(), marginTop: 20 }}>
        <p style={tipTitle}>🧪 The Phone Test</p>
        <p style={tipText}>
          Before publishing, send the thumbnail to your phone and view it in your camera roll at normal size. 
          If you can't instantly identify the subject, emotion, and text — simplify. This single test prevents 
          most thumbnail failures.
        </p>
        <div style={sourceTag}>— MrBeast/Chucky Appleby process</div>
      </div>
    </>
  )
}

export function DesktopTab() {
  return (
    <>
      <p style={{ fontSize: 13, color: '#B0B0BA', marginBottom: 20, lineHeight: 1.6 }}>
        Desktop only accounts for ~30% of views, but it's where most creators design and preview their 
        thumbnails — creating a dangerous bias toward complex designs that look great at full size but 
        fail on mobile.
      </p>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>⚠️ The Desktop Trap</h3>
      <div style={quoteBox}>
        "Designing for desktop instead of mobile is one of the most common thumbnail mistakes. 
        70% of YouTube is watched on mobile."
        <div style={sourceTag}>— vidIQ Thumbnail Masterclass</div>
      </div>

      <div style={{ ...tipCard('#ef4444') }}>
        <p style={tipTitle}>❌ What Goes Wrong</p>
        <p style={tipText}>
          Creators design on a 1920×1080 canvas and think their thumbnail looks perfect. Small text, 
          subtle details, thin borders, gradient overlays — all gorgeous at full res. Then it shrinks 
          to 160px wide in the mobile feed and becomes an unreadable blob.
        </p>
      </div>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>✅ Desktop-Specific Advantages</h3>
      {[
        { title: 'Hover preview', desc: 'On desktop, hovering triggers a video preview. Your first 5-6 seconds should visually match the thumbnail to convert undecided viewers.' },
        { title: 'Larger display', desc: 'Thumbnails render at 360×202px in the feed — twice the mobile size. Details are more visible, but don\'t rely on them.' },
        { title: 'Sidebar suggested', desc: 'Suggested videos sidebar shows thumbnails at ~168×94px — almost mobile-sized. Don\'t assume desktop = big thumbnails everywhere.' },
      ].map((t, i) => (
        <div key={i} style={tipCard()}>
          <p style={tipTitle}>{t.title}</p>
          <p style={tipText}>{t.desc}</p>
        </div>
      ))}

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>🎯 Autoplay Optimization</h3>
      <div style={quoteBox}>
        "YouTube now autoplays videos when you hover. First 5-6 seconds should visually match 
        the thumbnail. No audio needed — most people don't enable sound."
        <div style={sourceTag}>— MrBeast/Chucky Appleby</div>
      </div>
      <p style={{ fontSize: 13, color: '#B0B0BA', lineHeight: 1.6 }}>
        This is a desktop-only feature that can convert undecided viewers. Make sure your opening shot 
        confirms the promise of the thumbnail visually. Think of it as a "thumbnail in motion."
      </p>
    </>
  )
}

export function TVTab() {
  return (
    <>
      <div style={quoteBox}>
        "Don't optimize FOR TV, but don't make thumbnails that look bad on TV either."
        <div style={sourceTag}>— vidIQ Thumbnail Masterclass</div>
      </div>

      <p style={{ fontSize: 13, color: '#B0B0BA', marginBottom: 20, lineHeight: 1.6 }}>
        YouTube on smart TVs and streaming devices is the fastest-growing surface. Thumbnails display 
        much larger here — but the viewing distance is greater, which roughly balances out.
      </p>

      <h3 style={{ ...sectionTitle, fontSize: 17 }}>📺 TV Considerations</h3>
      {[
        { title: 'Larger display, farther distance', desc: 'Thumbnails are big on TV but viewed from 6-10 feet away. The net readability is similar to desktop. Design for mobile and you\'re fine.' },
        { title: 'Longer content performs better', desc: 'TV viewers tend to watch longer videos. If your content targets TV viewers, lean into that with your packaging.' },
        { title: 'Navigation is slow', desc: 'TV remotes make browsing harder. Your thumbnail needs to win on first impression — viewers won\'t scroll back.' },
        { title: 'Color accuracy varies', desc: 'TV color profiles differ widely. Stick to high-contrast, saturated colors that survive calibration differences.' },
      ].map((t, i) => (
        <div key={i} style={tipCard()}>
          <p style={tipTitle}>{t.title}</p>
          <p style={tipText}>{t.desc}</p>
        </div>
      ))}

      <div style={{ ...tipCard('#22c55e'), marginTop: 8 }}>
        <p style={tipTitle}>💡 The TV Rule</p>
        <p style={tipText}>
          If your thumbnail works at mobile size, it works everywhere — including TV. The complexity 
          sweet spot that reads on a phone will also read from across a living room. Mobile-first 
          design is universal design.
        </p>
      </div>
    </>
  )
}
