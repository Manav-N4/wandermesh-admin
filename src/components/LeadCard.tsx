import { useState } from 'react';
import type { Lead, LeadStatus } from '../types/lead';
import { formatDistanceToNow } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { getScreening, isHotLead } from '../lib/screening';

interface LeadCardProps {
  lead: Lead;
  onStatusChange: (id: string, status: LeadStatus) => void;
  onReject: (id: string) => void;
  isNew?: boolean;
}

const statusColors: Record<LeadStatus, string> = {
  New: '#3b82f6',
  Contacted: '#f59e0b',
  Qualified: '#10b981',
  Booked: '#8b5cf6',
  Approved: '#10b981',
};

type ChipTone = 'good' | 'bad' | 'warn' | 'info' | 'muted';

const answerTone = (v: string): ChipTone =>
  v === 'Yes' ? 'good' : v === 'No' ? 'bad' : v === 'Need details' ? 'warn' : 'muted';

const timelineTone: Record<string, ChipTone> = {
  Immediately: 'good',
  'Within 3 days': 'info',
  'Within 7 days': 'warn',
  'Still exploring': 'muted',
};

const LeadCard = ({ lead, onStatusChange, onReject, isNew }: LeadCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const screening = getScreening(lead);
  const { answers } = screening;
  const whyText = screening.whyText;
  const hot = isHotLead(screening);
  const source = [lead.utm_source, lead.utm_campaign].filter(Boolean).join(' / ');

  const screeningRows: { label: string; value: string | null; tone: (v: string) => ChipTone }[] = [
    { label: screening.priceQuote ? `Price (${screening.priceQuote})` : 'Price OK', value: answers.price_ok, tone: answerTone },
    { label: screening.datesQuote ? `Dates (${screening.datesQuote})` : 'Dates OK', value: answers.dates_ok, tone: answerTone },
    { label: 'Travelled solo', value: answers.solo_before, tone: () => 'muted' },
    { label: 'Confirm', value: answers.confirm_timeline, tone: (v) => timelineTone[v] ?? 'muted' },
    { label: 'Excited by', value: answers.excites_most, tone: () => 'muted' },
  ];

  const handleCopyPhone = () => {
    navigator.clipboard.writeText(lead.phone);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`lead-card ${isNew ? 'is-new' : ''}`}
    >
      <div className="card-header">
        <div className="header-main">
          <h3>
            {lead.name} {isNew && <span className="new-badge">NEW</span>}
            {hot && <span className="hot-badge" title="Wants to confirm immediately">HOT</span>}
          </h3>
          <div className="trip-tag">
            {lead.trip}
          </div>
        </div>
        <select
          value={lead.status}
          onChange={(e) => onStatusChange(lead.id, e.target.value as LeadStatus)}
          style={{ borderColor: statusColors[lead.status] }}
          className="status-selector"
        >
          <option value="New">New</option>
          <option value="Contacted">Contacted</option>
          <option value="Qualified">Qualified</option>
          <option value="Booked">Booked</option>
          <option value="Approved">Approved</option>
        </select>
      </div>

      <div className="card-content">
        <div className="info-grid">
          <div className="info-item">
            <span className="info-label">Phone:</span>
            <span className="phone-wrapper">
               {lead.phone}
               <button onClick={handleCopyPhone} className="copy-btn">
                 {copied ? 'Copied' : 'Copy'}
               </button>
            </span>
          </div>
          <div className="info-item">
            <span className="info-label">Gender:</span> {lead.gender}
          </div>
          <div className="info-item">
            <span className="info-label">Age:</span> {lead.age ?? '—'}
          </div>
          <div className="info-item">
            <span className="info-label">Insta:</span> 
            <a href={`https://instagram.com/${lead.insta_id.startsWith('@') ? lead.insta_id.slice(1) : lead.insta_id}`} target="_blank" rel="noreferrer">
              @{lead.insta_id.startsWith('@') ? lead.insta_id.slice(1) : lead.insta_id}
            </a>
          </div>
          <div className="info-item">
            <span className="info-label">Title:</span> {lead.occupation}
          </div>
          {source && (
            <div className="info-item">
              <span className="info-label">Source:</span> <span className="source-text">{source}</span>
            </div>
          )}
        </div>

        {screening.hasScreening && (
          <div className="screening-section">
            <span className="section-label">Screening</span>
            <dl className="screening-list">
              {screeningRows.map((row) => (
                <div className="screening-row" key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>
                    {row.value ? (
                      <span className={`chip chip-${row.tone(row.value)}`}>{row.value}</span>
                    ) : (
                      <span className="chip chip-empty">—</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        <div className="why-section">
          <button className="expand-trigger" onClick={() => setIsExpanded(!isExpanded)}>
            <span className="section-label">Why Join?</span>
            <span className="expand-icon">{isExpanded ? '−' : '+'}</span>
          </button>
          
          <AnimatePresence>
            {isExpanded ? (
              <motion.p
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="expanded-text"
              >
                {whyText}
              </motion.p>
            ) : (
              <p className="collapsed-text">{whyText.slice(0, 80)}{whyText.length > 80 ? '...' : ''}</p>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {lead.status !== 'Approved' && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="card-actions"
          >
            <button className="action-btn reject-btn" onClick={() => onReject(lead.id)}>
              Reject
            </button>
            <button className="action-btn approve-btn" onClick={() => onStatusChange(lead.id, 'Approved')}>
              Approve
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="card-footer">
        <span className="timestamp">
          {formatDistanceToNow(new Date(lead.created_at), { addSuffix: true })}
        </span>
      </div>

      <style>{`
        .lead-card {
          background: white;
          border-radius: 12px;
          padding: 1.25rem;
          border: 1px solid #e2e8f0;
          transition: all 0.2s;
          box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
          position: relative;
        }

        .lead-card:hover {
          box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
          transform: translateY(-2px);
          border-color: #cbd5e1;
        }

        .is-new {
          border-color: #3b82f6;
          background: #f0f7ff;
        }

        .new-badge {
          background: #3b82f6;
          color: white;
          font-size: 10px;
          padding: 2px 6px;
          border-radius: 4px;
          vertical-align: middle;
          margin-left: 8px;
        }

        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 1rem;
        }

        .header-main h3 {
          font-size: 1.1rem;
          color: #1e293b;
          margin-bottom: 4px;
        }

        .trip-tag {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          background: #f1f5f9;
          color: #475569;
          font-size: 11px;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 6px;
          text-transform: uppercase;
        }

        .status-selector {
          font-size: 12px;
          font-weight: 600;
          padding: 4px 8px;
          border-radius: 6px;
          border: 1.5px solid;
          background: white;
        }

        .info-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 8px;
          margin-bottom: 1rem;
        }

        .info-item {
          display: flex;
          align-items: baseline;
          gap: 8px;
          font-size: 13px;
          color: #1e293b;
        }

        .info-label {
          font-weight: 600;
          color: #94a3b8;
          min-width: 50px;
        }

        .phone-wrapper {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .copy-btn {
          padding: 2px 6px;
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          border-radius: 4px;
          color: #64748b;
          font-size: 10px;
          font-weight: 600;
        }

        .copy-btn:hover {
          background: #e2e8f0;
          color: #1e293b;
        }

        .info-item a {
          color: #3b82f6;
          font-weight: 500;
        }

        .why-section {
          background: #f8fafc;
          padding: 8px 12px;
          border-radius: 8px;
          margin-bottom: 1rem;
        }

        .expand-trigger {
          width: 100%;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0;
          background: none;
          color: inherit;
          border: none;
        }

        .section-label {
          font-size: 12px;
          font-weight: 700;
          color: #1e293b;
        }

        .expand-icon {
          font-size: 16px;
          color: #94a3b8;
        }

        .collapsed-text, .expanded-text {
          font-size: 13px;
          color: #475569;
          line-height: 1.4;
          margin-top: 4px;
          overflow-wrap: anywhere;
        }

        .expanded-text {
          white-space: pre-line;
        }

        .hot-badge {
          background: #f97316;
          color: white;
          font-size: 10px;
          font-weight: 700;
          padding: 2px 6px;
          border-radius: 4px;
          vertical-align: middle;
          margin-left: 8px;
        }

        .source-text {
          color: #475569;
          overflow-wrap: anywhere;
        }

        .screening-section {
          border: 1px solid #f1f5f9;
          padding: 8px 12px;
          border-radius: 8px;
          margin-bottom: 1rem;
        }

        .screening-list {
          margin: 6px 0 0;
          display: grid;
          gap: 6px;
        }

        .screening-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 4px 8px;
          font-size: 12px;
        }

        .screening-row dt {
          font-weight: 600;
          color: #94a3b8;
        }

        .screening-row dd {
          margin: 0;
          min-width: 0;
        }

        .chip {
          display: inline-block;
          font-size: 11px;
          font-weight: 600;
          padding: 2px 8px;
          border-radius: 999px;
          border: 1px solid transparent;
          overflow-wrap: anywhere;
        }

        .chip-good { background: #ecfdf5; color: #047857; border-color: #a7f3d0; }
        .chip-bad { background: #fef2f2; color: #b91c1c; border-color: #fecaca; }
        .chip-warn { background: #fffbeb; color: #b45309; border-color: #fde68a; }
        .chip-info { background: #f0fdfa; color: #0f766e; border-color: #99f6e4; }
        .chip-muted { background: #f1f5f9; color: #334155; border-color: #e2e8f0; }
        .chip-empty { color: #cbd5e1; padding: 0; }

        .card-footer {
          display: flex;
          justify-content: flex-end;
          padding-top: 0.5rem;
          border-top: 1px solid #f1f5f9;
        }

        .timestamp {
          font-size: 11px;
          color: #94a3b8;
          font-weight: 500;
        }

        .card-actions {
          display: flex;
          gap: 10px;
          margin: 0 0 1rem 0;
          overflow: hidden;
        }

        .action-btn {
          flex: 1;
          padding: 8px 16px;
          font-size: 13px;
          font-weight: 700;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          border: 1px solid transparent;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          outline: none;
        }

        .approve-btn {
          background: #10b981;
          color: white;
          box-shadow: 0 2px 4px rgba(16, 185, 129, 0.1);
        }

        .approve-btn:hover {
          background: #059669;
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(16, 185, 129, 0.2);
        }

        .approve-btn:active {
          transform: translateY(0);
        }

        .reject-btn {
          background: #fff5f5;
          color: #ef4444;
          border-color: #fee2e2;
        }

        .reject-btn:hover {
          background: #fecaca;
          color: #dc2626;
          border-color: #fca5a5;
          transform: translateY(-1px);
        }

        .reject-btn:active {
          transform: translateY(0);
        }
      `}</style>
    </motion.div>
  );
};

export default LeadCard;
