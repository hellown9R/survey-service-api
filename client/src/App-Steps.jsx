// STEPS ARCHITECTURE VERSION
// This is a complete rewrite focusing on the new steps/modules architecture
import { useState, useEffect, useRef } from 'react';
import { supabase } from './supabaseClient';
import Auth from './Auth';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

// Module type definitions
const MODULE_TYPES = [
  { type: 'nps', label: 'NPS', icon: '📊', description: 'Net Promoter Score (0-10 scale)' },
  { type: 'text', label: 'Free Text', icon: '✍️', description: 'Open-ended question' },
  { type: 'multiple_choice', label: 'Multiple Choice', icon: '☑️', description: 'Select from options' },
  { type: 'rating', label: 'Rating', icon: '⭐', description: 'Emoji rating scale' },
  { type: 'thank_you', label: 'Thank You', icon: '🎉', description: 'End screen' }
];

// Get default config for a module type
const getDefaultConfig = (moduleType) => {
  switch (moduleType) {
    case 'nps':
      return { question_text: 'How likely are you to recommend us?', style: 'colorful', min_label: 'Not likely', max_label: 'Very likely' };
    case 'text':
      return { question_text: 'What can we do to improve?', placeholder: 'Share your thoughts...', max_length: 500, rows: 4 };
    case 'multiple_choice':
      return { question_text: 'Which feature interests you most?', options: ['Option 1', 'Option 2', 'Option 3'], allow_multiple: false, allow_other: false };
    case 'rating':
      return { question_text: 'How satisfied are you?', emoji_set: 'satisfaction', scale: 5, labels: ['Very dissatisfied', 'Dissatisfied', 'Neutral', 'Satisfied', 'Very satisfied'] };
    case 'thank_you':
      return { title: 'Thank you!', message: 'Your feedback helps us improve.', icon: 'checkmark' };
    default:
      return {};
  }
};

// Sortable Step Card Component
const SortableStepCard = ({ step, index, onUpdate, onDelete, expanded, onToggleExpand }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  const moduleInfo = MODULE_TYPES.find(m => m.type === step.module_type) || { icon: '📝', label: step.module_type };

  return (
    <div ref={setNodeRef} style={{...style, background: 'white', border: '1px solid #e5e7eb', borderRadius: '12px', marginBottom: '12px'}}>
      <div style={{padding: '16px', display: 'flex', alignItems: 'center', gap: '12px', cursor: expanded ? 'default' : 'pointer'}} onClick={() => !expanded && onToggleExpand()}>
        <div {...attributes} {...listeners} style={{cursor: 'grab', fontSize: '18px', color: '#9ca3af'}}>⋮⋮</div>
        <div style={{fontSize: '24px'}}>{moduleInfo.icon}</div>
        <div style={{flex: 1}}>
          <div style={{fontSize: '14px', fontWeight: '600', color: '#111827'}}>{moduleInfo.label}</div>
          <div style={{fontSize: '12px', color: '#6b7280', marginTop: '2px'}}>{step.config?.question_text || step.config?.title || 'Configure this step'}</div>
        </div>
        <button onClick={(e) => { e.stopPropagation(); onToggleExpand(); }} style={{padding: '4px 8px', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '12px', color: '#6b7280'}}>
          {expanded ? '▲' : '▼'}
        </button>
        <button onClick={(e) => { e.stopPropagation(); onDelete(); }} style={{padding: '4px 8px', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '16px', color: '#ef4444'}}>×</button>
      </div>

      {expanded && (
        <div style={{padding: '0 16px 16px 16px', borderTop: '1px solid #f3f4f6'}}>
          <StepConfigForm step={step} onChange={onUpdate} />
        </div>
      )}
    </div>
  );
};

// Step Configuration Form
const StepConfigForm = ({ step, onChange }) => {
  const config = step.config || {};

  const updateConfig = (key, value) => {
    onChange({ ...step, config: { ...config, [key]: value } });
  };

  switch (step.module_type) {
    case 'nps':
      return (
        <div style={{marginTop: '16px'}}>
          <Input label="Question" value={config.question_text || ''} onChange={e => updateConfig('question_text', e.target.value)} />
          <Select label="Style" value={config.style || 'colorful'} onChange={e => updateConfig('style', e.target.value)}>
            <option value="colorful">Colorful</option>
            <option value="minimal">Minimal</option>
          </Select>
        </div>
      );

    case 'text':
      return (
        <div style={{marginTop: '16px'}}>
          <Input label="Question" value={config.question_text || ''} onChange={e => updateConfig('question_text', e.target.value)} />
          <Input label="Placeholder" value={config.placeholder || ''} onChange={e => updateConfig('placeholder', e.target.value)} />
          <Input label="Max Length" type="number" value={config.max_length || 500} onChange={e => updateConfig('max_length', parseInt(e.target.value))} />
        </div>
      );

    case 'multiple_choice':
      return (
        <div style={{marginTop: '16px'}}>
          <Input label="Question" value={config.question_text || ''} onChange={e => updateConfig('question_text', e.target.value)} />
          <div style={{marginBottom: '12px'}}>
            <label style={{display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '500', color: '#374151'}}>Options (one per line)</label>
            <textarea
              value={(config.options || []).join('\n')}
              onChange={e => updateConfig('options', e.target.value.split('\n').filter(o => o.trim()))}
              rows={4}
              style={{width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #e5e7eb', fontSize: '14px', resize: 'vertical'}}
            />
          </div>
        </div>
      );

    case 'rating':
      return (
        <div style={{marginTop: '16px'}}>
          <Input label="Question" value={config.question_text || ''} onChange={e => updateConfig('question_text', e.target.value)} />
          <Select label="Emoji Set" value={config.emoji_set || 'satisfaction'} onChange={e => updateConfig('emoji_set', e.target.value)}>
            <option value="satisfaction">Satisfaction (😞-😄)</option>
            <option value="stars">Stars (⭐)</option>
            <option value="hearts">Hearts (❤️)</option>
          </Select>
        </div>
      );

    case 'thank_you':
      return (
        <div style={{marginTop: '16px'}}>
          <Input label="Title" value={config.title || ''} onChange={e => updateConfig('title', e.target.value)} />
          <Input label="Message" value={config.message || ''} onChange={e => updateConfig('message', e.target.value)} />
        </div>
      );

    default:
      return <div>Unknown module type</div>;
  }
};

// Simple input component
const Input = ({ label, ...props }) => (
  <div style={{marginBottom: '16px'}}>
    <label style={{display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#374151'}}>{label}</label>
    <input {...props} style={{width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #e5e7eb', fontSize: '14px'}} />
  </div>
);

// Simple select component
const Select = ({ label, children, ...props }) => (
  <div style={{marginBottom: '16px'}}>
    <label style={{display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#374151'}}>{label}</label>
    <select {...props} style={{width: '100%', padding: '10px', borderRadius: '6px', border: '1px solid #e5e7eb', fontSize: '14px'}}>
      {children}
    </select>
  </div>
);

// Module Picker Modal
const ModulePicker = ({ onSelect, onClose }) => {
  return (
    <div style={{position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000}} onClick={onClose}>
      <div style={{background: 'white', borderRadius: '16px', padding: '32px', maxWidth: '600px', width: '90%'}} onClick={e => e.stopPropagation()}>
        <h3 style={{margin: '0 0 24px 0', fontSize: '20px', fontWeight: '600'}}>Add Step</h3>
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px'}}>
          {MODULE_TYPES.map(module => (
            <div
              key={module.type}
              onClick={() => { onSelect(module.type); onClose(); }}
              style={{padding: '20px', border: '1px solid #e5e7eb', borderRadius: '12px', cursor: 'pointer', transition: 'all 0.2s'}}
              onMouseEnter={e => e.currentTarget.style.borderColor = '#111827'}
              onMouseLeave={e => e.currentTarget.style.borderColor = '#e5e7eb'}
            >
              <div style={{fontSize: '32px', marginBottom: '8px'}}>{module.icon}</div>
              <div style={{fontSize: '14px', fontWeight: '600', marginBottom: '4px'}}>{module.label}</div>
              <div style={{fontSize: '12px', color: '#6b7280'}}>{module.description}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// Main App Component
export default function App() {
  const [session, setSession] = useState(null);
  const [accountId, setAccountId] = useState(null);
  const [loadingAccount, setLoadingAccount] = useState(true);

  // Data
  const [surveys, setSurveys] = useState([]);
  const [view, setView] = useState('surveys'); // 'surveys' | 'editor'
  const [editingSurveyId, setEditingSurveyId] = useState(null);
  const [surveyData, setSurveyData] = useState({ name: '', status: 'draft' });
  const [steps, setSteps] = useState([]);
  const [expandedStep, setExpandedStep] = useState(null);
  const [showModulePicker, setShowModulePicker] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  // Check authentication
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => setSession(s));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  // Fetch account ID
  useEffect(() => {
    const fetchAccount = async () => {
      try {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        if (!currentSession) return;

        const response = await fetch('http://localhost:8080/auth/me', {
          headers: { 'Authorization': `Bearer ${currentSession.access_token}` }
        });

        if (response.ok) {
          const accountData = await response.json();
          setAccountId(accountData.id);
        }
      } catch (error) {
        console.error('Error fetching account:', error);
      } finally {
        setLoadingAccount(false);
      }
    };
    fetchAccount();
  }, [session]);

  // Fetch surveys
  useEffect(() => {
    if (accountId) {
      fetch(`http://localhost:8080/api/surveys`, {
        headers: { 'x-account-id': accountId }
      })
        .then(res => res.json())
        .then(data => setSurveys(Array.isArray(data) ? data : []))
        .catch(err => console.error(err));
    }
  }, [accountId]);

  // Handlers
  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const createNewSurvey = async () => {
    if (!accountId) return;

    try {
      const res = await fetch('http://localhost:8080/api/surveys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-account-id': accountId },
        body: JSON.stringify({ name: 'New Survey', template: 'nps' })
      });

      if (!res.ok) throw new Error('Failed to create survey');
      const survey = await res.json();

      setEditingSurveyId(survey.id);
      setSurveyData({ name: survey.name, status: survey.status });
      setSteps(survey.steps || []);
      setView('editor');
      showToast('Survey created!');
    } catch (e) {
      console.error(e);
      alert('Failed to create survey');
    }
  };

  const openEditor = async (survey) => {
    setEditingSurveyId(survey.id);
    setSurveyData({ name: survey.name, status: survey.status });

    // Fetch steps
    try {
      const res = await fetch(`http://localhost:8080/api/surveys/${survey.id}`, {
        headers: { 'x-account-id': accountId }
      });
      const data = await res.json();
      setSteps(data.steps || []);
    } catch (e) {
      console.error(e);
    }

    setView('editor');
  };

  const saveSurveyName = async () => {
    if (!editingSurveyId) return;

    try {
      await fetch(`http://localhost:8080/api/surveys/${editingSurveyId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-account-id': accountId },
        body: JSON.stringify({ name: surveyData.name })
      });
      showToast('Survey name saved');
    } catch (e) {
      console.error(e);
    }
  };

  const addStep = async (moduleType) => {
    if (!editingSurveyId) return;

    const newStep = {
      module_type: moduleType,
      config: getDefaultConfig(moduleType),
      is_required: true
    };

    try {
      const res = await fetch(`http://localhost:8080/api/surveys/${editingSurveyId}/steps`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-account-id': accountId },
        body: JSON.stringify(newStep)
      });

      if (!res.ok) throw new Error('Failed to add step');
      const created = await res.json();
      setSteps([...steps, created]);
      showToast(`${moduleType} step added`);
    } catch (e) {
      console.error(e);
    }
  };

  const updateStep = async (updatedStep) => {
    try {
      await fetch(`http://localhost:8080/api/surveys/${editingSurveyId}/steps/${updatedStep.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-account-id': accountId },
        body: JSON.stringify({ config: updatedStep.config })
      });

      setSteps(steps.map(s => s.id === updatedStep.id ? updatedStep : s));
      showToast('Step updated');
    } catch (e) {
      console.error(e);
    }
  };

  const deleteStep = async (stepId) => {
    try {
      await fetch(`http://localhost:8080/api/surveys/${editingSurveyId}/steps/${stepId}`, {
        method: 'DELETE',
        headers: { 'x-account-id': accountId }
      });

      setSteps(steps.filter(s => s.id !== stepId));
      showToast('Step deleted');
    } catch (e) {
      console.error(e);
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      const oldIndex = steps.findIndex(s => s.id === active.id);
      const newIndex = steps.findIndex(s => s.id === over.id);
      const reordered = arrayMove(steps, oldIndex, newIndex).map((s, idx) => ({ ...s, step_order: idx }));

      setSteps(reordered);

      // Save to backend
      try {
        await fetch(`http://localhost:8080/api/surveys/${editingSurveyId}/steps/reorder`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-account-id': accountId },
          body: JSON.stringify({ steps: reordered.map(s => ({ id: s.id, step_order: s.step_order })) })
        });
      } catch (e) {
        console.error(e);
      }
    }
  };

  const togglePublish = async () => {
    const newStatus = surveyData.status === 'active' ? 'draft' : 'active';

    try {
      await fetch(`http://localhost:8080/api/surveys/${editingSurveyId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'x-account-id': accountId },
        body: JSON.stringify({ status: newStatus })
      });

      setSurveyData({ ...surveyData, status: newStatus });
      showToast(newStatus === 'active' ? 'Survey published!' : 'Survey unpublished');
    } catch (e) {
      console.error(e);
    }
  };

  if (!session) return <Auth />;
  if (loadingAccount) return <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh'}}>Loading...</div>;

  return (
    <div style={{display: 'flex', height: '100vh', fontFamily: 'Inter, sans-serif', background: '#fafafa'}}>
      {/* Sidebar */}
      <aside style={{width: '240px', background: 'white', borderRight: '1px solid #e5e7eb', padding: '32px 20px', display: 'flex', flexDirection: 'column'}}>
        <h2 style={{fontSize: '20px', fontWeight: '700', marginBottom: '32px', color: '#111827'}}>Sirvey</h2>
        <nav style={{flex: 1}}>
          <div style={{padding: '10px 16px', fontSize: '14px', fontWeight: view === 'surveys' ? '600' : '400', cursor: 'pointer', background: view === 'surveys' ? '#C7D2FE' : 'transparent', borderRadius: '8px'}} onClick={() => setView('surveys')}>
            Surveys
          </div>
        </nav>
        <button onClick={() => supabase.auth.signOut()} style={{padding: '10px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '500'}}>Log Out</button>
      </aside>

      {/* Main Content */}
      <main style={{flex: 1, overflowY: 'auto', padding: '48px 64px'}}>
        {view === 'surveys' && (
          <>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px'}}>
              <h1 style={{fontSize: '36px', fontWeight: '600', margin: 0}}>Surveys</h1>
              <button onClick={createNewSurvey} style={{background: '#111827', color: 'white', border: 'none', padding: '12px 24px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer'}}>
                + Create Survey
              </button>
            </div>

            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px'}}>
              {surveys.map(survey => (
                <div key={survey.id} onClick={() => openEditor(survey)} style={{background: 'white', padding: '24px', borderRadius: '12px', border: '1px solid #e5e7eb', cursor: 'pointer'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '16px'}}>
                    <div style={{width: '48px', height: '48px', borderRadius: '10px', background: '#111827', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px'}}>📊</div>
                    <span style={{fontSize: '11px', fontWeight: '600', textTransform: 'capitalize', color: survey.status === 'active' ? '#16a34a' : '#f59e0b', background: survey.status === 'active' ? '#dcfce7' : '#fef3c7', padding: '6px 12px', borderRadius: '6px'}}>
                      {survey.status === 'active' ? 'Live' : 'Draft'}
                    </span>
                  </div>
                  <h3 style={{margin: '0 0 6px 0', fontSize: '18px', fontWeight: '600'}}>{survey.name}</h3>
                  <p style={{margin: 0, fontSize: '14px', color: '#6b7280'}}>Created {new Date(survey.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {view === 'editor' && (
          <>
            <div style={{marginBottom: '32px'}}>
              <button onClick={() => setView('surveys')} style={{background: 'transparent', border: 'none', color: '#6b7280', cursor: 'pointer', marginBottom: '16px'}}>← Back</button>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                <input
                  value={surveyData.name}
                  onChange={e => setSurveyData({ ...surveyData, name: e.target.value })}
                  onBlur={saveSurveyName}
                  style={{fontSize: '32px', fontWeight: '600', border: 'none', background: 'transparent', outline: 'none', flex: 1}}
                />
                <button onClick={togglePublish} style={{padding: '10px 20px', background: surveyData.status === 'active' ? '#ef4444' : '#16a34a', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer'}}>
                  {surveyData.status === 'active' ? 'Unpublish' : 'Publish'}
                </button>
              </div>
            </div>

            <div style={{marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
              <h2 style={{fontSize: '20px', fontWeight: '600', margin: 0}}>Steps</h2>
              <button onClick={() => setShowModulePicker(true)} style={{padding: '8px 16px', background: '#111827', color: 'white', border: 'none', borderRadius: '8px', fontWeight: '500', cursor: 'pointer'}}>
                + Add Step
              </button>
            </div>

            <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={steps.map(s => s.id)} strategy={verticalListSortingStrategy}>
                {steps.map((step, index) => (
                  <SortableStepCard
                    key={step.id}
                    step={step}
                    index={index}
                    onUpdate={updateStep}
                    onDelete={() => deleteStep(step.id)}
                    expanded={expandedStep === step.id}
                    onToggleExpand={() => setExpandedStep(expandedStep === step.id ? null : step.id)}
                  />
                ))}
              </SortableContext>
            </DndContext>

            {steps.length === 0 && (
              <div style={{padding: '48px', textAlign: 'center', color: '#6b7280', border: '2px dashed #e5e7eb', borderRadius: '12px'}}>
                <p>No steps yet. Add your first step to get started!</p>
              </div>
            )}
          </>
        )}
      </main>

      {/* Toast Notification */}
      {toastMsg && (
        <div style={{position: 'fixed', bottom: '20px', left: '50%', transform: 'translateX(-50%)', background: '#111827', color: 'white', padding: '12px 24px', borderRadius: '30px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 9999}}>
          <span>✓</span> {toastMsg}
        </div>
      )}

      {/* Module Picker */}
      {showModulePicker && <ModulePicker onSelect={addStep} onClose={() => setShowModulePicker(false)} />}
    </div>
  );
}
