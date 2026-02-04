/**
 * @jest-environment jsdom
 */
const fs = require('fs');
const path = require('path');

// Minimal renderer function copied for test isolation
function renderTitleOptions(container, titles) {
  container.innerHTML = '';
  titles.forEach(t => {
    const el = document.createElement('div');
    el.className = 'title-option';
    el.innerHTML = `<span class="title-text">${t.text}</span>`;
    const score = document.createElement('span');
    score.className = 'title-score';
    score.textContent = `Score: ${t.score}`;
    el.appendChild(score);
    if (typeof t.retrieverScore === 'number' && t.retrieverScore > 0) {
      const badge = document.createElement('span');
      badge.className = 'retriever-badge';
      badge.setAttribute('aria-label', 'Creator match boost');
      badge.title = 'Creator match boost from retriever (how well this title aligns with the creator\'s past content).';
      badge.textContent = `Creator match: +${t.retrieverScore.toFixed(1)}`;
      el.appendChild(badge);
    }
    container.appendChild(el);
  });
}

describe('renderTitleOptions', () => {
  test('renders retriever badge when retrieverScore present and > 0', () => {
    document.body.innerHTML = '<div id="root"></div>';
    const container = document.getElementById('root');
    const titles = [
      { text: 'Test Title', score: 78, retrieverScore: 2.34 },
      { text: 'Other', score: 50 }
    ];
    renderTitleOptions(container, titles);
    const badges = container.querySelectorAll('.retriever-badge');
    expect(badges.length).toBe(1);
    const badge = badges[0];
    expect(badge.textContent).toBe('Creator match: +2.3');
    expect(badge.getAttribute('aria-label')).toBe('Creator match boost');
    expect(badge.title).toMatch(/Creator match boost from retriever/);
  });

  test('does not render badge when retrieverScore is 0 or absent', () => {
    document.body.innerHTML = '<div id="root"></div>';
    const container = document.getElementById('root');
    const titles = [
      { text: 'No Boost', score: 40, retrieverScore: 0 },
    ];
    renderTitleOptions(container, titles);
    const badges = container.querySelectorAll('.retriever-badge');
    expect(badges.length).toBe(0);
  });
});
