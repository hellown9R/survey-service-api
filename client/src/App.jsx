import { useState, useEffect, useRef } from 'react'
import { supabase } from './supabaseClient'
import Auth from './Auth'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

// --- UI COMPONENTS ---

const Toast = ({ message }) => (
  <div style={{
    position: 'fixed', bottom: '20px', left: '50%', transform: 'translateX(-50%)',
    background: '#111827', color: 'white', padding: '12px 24px', borderRadius: '30px',
    boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 9999, fontSize: '14px', fontWeight: '500',
    display: 'flex', alignItems: 'center', gap: '8px', animation: 'fadeIn 0.3s ease'
  }}>
    <span>✓</span> {message}
  </div>
)

const DeleteModal = ({ onConfirm, onCancel }) => (
  <div style={{
    position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)',
    display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100
  }}>
    <div style={{background: 'white', padding: '32px', borderRadius: '16px', width: '400px', textAlign: 'center'}}>
      <h3 style={{marginTop: 0, fontSize: '20px', color: '#1f2937'}}>Delete Survey?</h3>
      <p style={{color: '#6b7280', marginBottom: '24px'}}>This action cannot be reversed. All responses associated with this survey will be permanently deleted.</p>
      <div style={{display: 'flex', gap: '12px', justifyContent: 'center'}}>
        <button onClick={onCancel} style={{padding: '12px 24px', borderRadius: '8px', border: '1px solid #e5e7eb', background: 'white', cursor: 'pointer', fontWeight: 600}}>Cancel</button>
        <button onClick={onConfirm} style={{padding: '12px 24px', borderRadius: '8px', border: 'none', background: '#ef4444', color: 'white', cursor: 'pointer', fontWeight: 600}}>Delete Forever</button>
      </div>
    </div>
  </div>
)

const SurveyTypeModal = ({ onSelect, onCancel }) => (
  <div style={{
    position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)',
    display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100
  }}>
    <div style={{background: 'white', padding: '40px', borderRadius: '16px', width: '500px'}}>
      <h3 style={{marginTop: 0, fontSize: '24px', color: '#1f2937', marginBottom: '8px'}}>Choose Survey Template</h3>
      <p style={{color: '#6b7280', marginBottom: '32px', fontSize: '14px'}}>Start with a pre-built template</p>
      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px'}}>
        <div
          onClick={() => onSelect('nps')}
          style={{
            border: '2px solid #e5e7eb', borderRadius: '12px', padding: '24px', cursor: 'pointer',
            transition: 'all 0.2s', textAlign: 'center'
          }}
          onMouseEnter={(e) => e.currentTarget.style.borderColor = '#111827'}
          onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
        >
          <div style={{fontSize: '48px', marginBottom: '12px'}}>📊</div>
          <div style={{fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '4px'}}>NPS Survey</div>
          <div style={{fontSize: '13px', color: '#6b7280'}}>0-10 scale + Thank You</div>
        </div>
        <div
          onClick={() => onSelect('feedback')}
          style={{
            border: '2px solid #e5e7eb', borderRadius: '12px', padding: '24px', cursor: 'pointer',
            transition: 'all 0.2s', textAlign: 'center'
          }}
          onMouseEnter={(e) => e.currentTarget.style.borderColor = '#111827'}
          onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
        >
          <div style={{fontSize: '48px', marginBottom: '12px'}}>💬</div>
          <div style={{fontSize: '16px', fontWeight: '600', color: '#111827', marginBottom: '4px'}}>Feedback Survey</div>
          <div style={{fontSize: '13px', color: '#6b7280'}}>Text input + Thank You</div>
        </div>
      </div>
      <button onClick={onCancel} style={{
        width: '100%', padding: '12px', border: '1px solid #e5e7eb', background: 'white',
        borderRadius: '8px', cursor: 'pointer', fontWeight: 600, color: '#6b7280'
      }}>Cancel</button>
    </div>
  </div>
)

const ModulePickerModal = ({ onSelect, onCancel }) => (
  <div style={{
    position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)',
    display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100
  }}>
    <div style={{background: 'white', padding: '40px', borderRadius: '16px', width: '600px'}}>
      <h3 style={{marginTop: 0, fontSize: '24px', color: '#1f2937', marginBottom: '8px'}}>Add Step</h3>
      <p style={{color: '#6b7280', marginBottom: '32px', fontSize: '14px'}}>Choose a module type</p>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px'}}>
        {[
          { type: 'nps', icon: '📊', label: 'NPS' },
          { type: 'text', icon: '💬', label: 'Free Text' },
          { type: 'multiple_choice', icon: '☑️', label: 'Multiple Choice' },
          { type: 'rating', icon: '⭐', label: 'Rating' },
          { type: 'thank_you', icon: '🎉', label: 'Thank You' },
        ].map(module => (
          <div
            key={module.type}
            onClick={() => onSelect(module.type)}
            style={{
              border: '2px solid #e5e7eb', borderRadius: '12px', padding: '20px', cursor: 'pointer',
              transition: 'all 0.2s', textAlign: 'center'
            }}
            onMouseEnter={(e) => e.currentTarget.style.borderColor = '#111827'}
            onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
          >
            <div style={{fontSize: '36px', marginBottom: '8px'}}>{module.icon}</div>
            <div style={{fontSize: '14px', fontWeight: '600', color: '#111827'}}>{module.label}</div>
          </div>
        ))}
      </div>
      <button onClick={onCancel} style={{
        width: '100%', padding: '12px', border: '1px solid #e5e7eb', background: 'white',
        borderRadius: '8px', cursor: 'pointer', fontWeight: 600, color: '#6b7280'
      }}>Cancel</button>
    </div>
  </div>
)

const StyledInput = ({ label, ...props }) => {
  return (
    <div style={{ marginBottom: '20px' }}>
      <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '500', color: '#374151' }}>{label}</label>
      <input
        {...props}
        style={{
          width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb',
          backgroundColor: '#ffffff', color: '#1f2937', fontSize: '14px', outline: 'none',
          boxShadow: 'none', transition: 'all 0.2s ease', boxSizing: 'border-box'
        }}
      />
    </div>
  );
};

const StyledSelect = ({ label, children, ...props }) => {
  return (
    <div style={{ marginBottom: '20px' }}>
      <label style={{ display: 'block', marginBottom: '8px', fontSize: '13px', fontWeight: '500', color: '#374151' }}>{label}</label>
      <select
        {...props}
        style={{
          width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb',
          backgroundColor: '#ffffff', color: '#1f2937', fontSize: '14px', outline: 'none',
          boxShadow: 'none', transition: 'all 0.2s ease', boxSizing: 'border-box'
        }}
      >
        {children}
      </select>
    </div>
  );
};

// --- SORTABLE STEP CARD ---
const SortableStepCard = ({ step, index, onDelete, onEdit, isEditing }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: step.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const getModuleIcon = (type) => {
    const icons = {
      nps: '📊',
      text: '💬',
      multiple_choice: '☑️',
      rating: '⭐',
      thank_you: '🎉'
    };
    return icons[type] || '❓';
  };

  const getModuleLabel = (type) => {
    const labels = {
      nps: 'NPS',
      text: 'Free Text',
      multiple_choice: 'Multiple Choice',
      rating: 'Rating',
      thank_you: 'Thank You'
    };
    return labels[type] || type;
  };

  const getStepTitle = (step) => {
    if (step.config?.question_text) return step.config.question_text;
    if (step.config?.title) return step.config.title;
    return getModuleLabel(step.module_type);
  };

  return (
    <div ref={setNodeRef} style={style}>
      <div style={{
        background: isEditing ? '#f0f9ff' : 'white',
        border: isEditing ? '2px solid #3b82f6' : '1px solid #e5e7eb',
        borderRadius: '12px',
        padding: '16px',
        marginBottom: '12px',
        cursor: 'pointer',
        transition: 'all 0.2s'
      }}
      onClick={onEdit}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div {...attributes} {...listeners} style={{ cursor: 'grab', fontSize: '18px', color: '#9ca3af' }}>
            ☰
          </div>
          <div style={{ fontSize: '24px' }}>{getModuleIcon(step.module_type)}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '14px', fontWeight: '600', color: '#111827', marginBottom: '2px' }}>
              {getStepTitle(step)}
            </div>
            <div style={{ fontSize: '12px', color: '#6b7280' }}>
              {getModuleLabel(step.module_type)}
              {step.is_required && (
                <span style={{
                  marginLeft: '8px',
                  fontSize: '10px',
                  fontWeight: '600',
                  color: '#dc2626',
                  background: '#fee2e2',
                  padding: '2px 6px',
                  borderRadius: '4px'
                }}>REQUIRED</span>
              )}
            </div>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ef4444',
              fontSize: '18px',
              cursor: 'pointer',
              padding: '4px 8px'
            }}
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
};

// --- STEP CONFIGURATION FORM ---
const StepConfigForm = ({ step, onChange, allSteps }) => {
  const [showSkipLogic, setShowSkipLogic] = useState(false);

  const updateConfig = (key, value) => {
    onChange({
      ...step,
      config: { ...step.config, [key]: value }
    });
  };

  const updateSkipLogic = (logic) => {
    onChange({
      ...step,
      skip_logic: logic
    });
  };

  const addCondition = () => {
    const newCondition = {
      source_step_id: '',
      operator: '=',
      value: '',
      action: 'show'
    };
    const currentLogic = step.skip_logic || { conditions: [], logic: 'AND' };
    updateSkipLogic({
      ...currentLogic,
      conditions: [...currentLogic.conditions, newCondition]
    });
  };

  const updateCondition = (index, field, value) => {
    const conditions = [...(step.skip_logic?.conditions || [])];
    conditions[index] = { ...conditions[index], [field]: value };
    updateSkipLogic({
      ...(step.skip_logic || { logic: 'AND' }),
      conditions
    });
  };

  const removeCondition = (index) => {
    const conditions = [...(step.skip_logic?.conditions || [])];
    conditions.splice(index, 1);
    updateSkipLogic({
      ...(step.skip_logic || { logic: 'AND' }),
      conditions
    });
  };

  const previousSteps = allSteps.filter(s => s.step_order < step.step_order);

  return (
    <div style={{ marginTop: '24px', padding: '20px', background: '#f9fafb', borderRadius: '8px' }}>
      <h4 style={{ margin: '0 0 16px 0', fontSize: '14px', fontWeight: '600', color: '#111827' }}>
        Step Configuration
      </h4>

      {/* NPS Configuration */}
      {step.module_type === 'nps' && (
        <>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#374151' }}>
              Question Text
            </label>
            <textarea
              value={step.config?.question_text || ''}
              onChange={(e) => updateConfig('question_text', e.target.value)}
              rows={2}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb',
                fontSize: '14px', fontFamily: 'inherit', boxSizing: 'border-box', resize: 'vertical'
              }}
              placeholder="How likely are you to recommend us?"
            />
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#374151' }}>
              Minimum Label (0)
            </label>
            <input
              type="text"
              value={step.config?.min_label || ''}
              onChange={(e) => updateConfig('min_label', e.target.value)}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb',
                fontSize: '14px', boxSizing: 'border-box'
              }}
              placeholder="Not likely"
            />
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#374151' }}>
              Maximum Label (10)
            </label>
            <input
              type="text"
              value={step.config?.max_label || ''}
              onChange={(e) => updateConfig('max_label', e.target.value)}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb',
                fontSize: '14px', boxSizing: 'border-box'
              }}
              placeholder="Very likely"
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
            <input
              type="checkbox"
              checked={step.is_required || false}
              onChange={(e) => onChange({ ...step, is_required: e.target.checked })}
            />
            Required
          </label>
        </>
      )}

      {/* Text Configuration */}
      {step.module_type === 'text' && (
        <>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#374151' }}>
              Question Text
            </label>
            <textarea
              value={step.config?.question_text || ''}
              onChange={(e) => updateConfig('question_text', e.target.value)}
              rows={2}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb',
                fontSize: '14px', fontFamily: 'inherit', boxSizing: 'border-box', resize: 'vertical'
              }}
              placeholder="What's on your mind?"
            />
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#374151' }}>
              Placeholder
            </label>
            <input
              type="text"
              value={step.config?.placeholder || ''}
              onChange={(e) => updateConfig('placeholder', e.target.value)}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb',
                fontSize: '14px', boxSizing: 'border-box'
              }}
              placeholder="Type here..."
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
            <input
              type="checkbox"
              checked={step.is_required || false}
              onChange={(e) => onChange({ ...step, is_required: e.target.checked })}
            />
            Required
          </label>
        </>
      )}

      {/* Multiple Choice Configuration */}
      {step.module_type === 'multiple_choice' && (
        <>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#374151' }}>
              Question Text
            </label>
            <textarea
              value={step.config?.question_text || ''}
              onChange={(e) => updateConfig('question_text', e.target.value)}
              rows={2}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb',
                fontSize: '14px', fontFamily: 'inherit', boxSizing: 'border-box', resize: 'vertical'
              }}
              placeholder="Choose an option"
            />
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#374151' }}>
              Options
            </label>
            {(step.config?.options || []).map((option, idx) => (
              <div key={idx} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                <input
                  type="text"
                  value={option}
                  onChange={(e) => {
                    const newOptions = [...(step.config?.options || [])];
                    newOptions[idx] = e.target.value;
                    updateConfig('options', newOptions);
                  }}
                  style={{
                    flex: 1, padding: '8px 12px', borderRadius: '6px', border: '1px solid #e5e7eb',
                    fontSize: '14px', boxSizing: 'border-box'
                  }}
                  placeholder={`Option ${idx + 1}`}
                />
                <button
                  onClick={() => {
                    const newOptions = [...(step.config?.options || [])];
                    newOptions.splice(idx, 1);
                    updateConfig('options', newOptions);
                  }}
                  style={{
                    background: '#fee2e2', border: 'none', borderRadius: '6px', padding: '8px 12px',
                    cursor: 'pointer', color: '#dc2626', fontWeight: '600', fontSize: '14px'
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              onClick={() => {
                const newOptions = [...(step.config?.options || []), ''];
                updateConfig('options', newOptions);
              }}
              style={{
                background: '#f3f4f6', border: 'none', borderRadius: '6px', padding: '8px 16px',
                cursor: 'pointer', color: '#374151', fontWeight: '600', fontSize: '14px', width: '100%'
              }}
            >
              + Add Option
            </button>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
            <input
              type="checkbox"
              checked={step.is_required || false}
              onChange={(e) => onChange({ ...step, is_required: e.target.checked })}
            />
            Required
          </label>
        </>
      )}

      {/* Rating Configuration */}
      {step.module_type === 'rating' && (
        <>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#374151' }}>
              Question Text
            </label>
            <textarea
              value={step.config?.question_text || ''}
              onChange={(e) => updateConfig('question_text', e.target.value)}
              rows={2}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb',
                fontSize: '14px', fontFamily: 'inherit', boxSizing: 'border-box', resize: 'vertical'
              }}
              placeholder="How would you rate your experience?"
            />
          </div>
          <div style={{ marginBottom: '16px', padding: '12px', background: '#fff', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
            <div style={{ fontSize: '13px', fontWeight: '500', color: '#374151', marginBottom: '8px' }}>
              Emojis (Fixed)
            </div>
            <div style={{ fontSize: '24px', display: 'flex', gap: '8px' }}>
              😞 😕 😐 🙂 😄
            </div>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px' }}>
            <input
              type="checkbox"
              checked={step.is_required || false}
              onChange={(e) => onChange({ ...step, is_required: e.target.checked })}
            />
            Required
          </label>
        </>
      )}

      {/* Thank You Configuration */}
      {step.module_type === 'thank_you' && (
        <>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#374151' }}>
              Title
            </label>
            <input
              type="text"
              value={step.config?.title || ''}
              onChange={(e) => updateConfig('title', e.target.value)}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb',
                fontSize: '14px', boxSizing: 'border-box'
              }}
              placeholder="Thank you!"
            />
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '500', color: '#374151' }}>
              Message
            </label>
            <textarea
              value={step.config?.message || ''}
              onChange={(e) => updateConfig('message', e.target.value)}
              rows={3}
              style={{
                width: '100%', padding: '10px 12px', borderRadius: '6px', border: '1px solid #e5e7eb',
                fontSize: '14px', fontFamily: 'inherit', boxSizing: 'border-box', resize: 'vertical'
              }}
              placeholder="Your feedback helps us improve"
            />
          </div>
        </>
      )}

      {/* Skip Logic - Only for non-thank-you modules */}
      {step.module_type !== 'thank_you' && (
        <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #e5e7eb' }}>
          <button
            onClick={() => setShowSkipLogic(!showSkipLogic)}
            style={{
              background: 'transparent', border: 'none', color: '#3b82f6', fontSize: '14px',
              fontWeight: '500', cursor: 'pointer', padding: 0, textDecoration: 'underline'
            }}
          >
            {showSkipLogic ? '− Hide Skip Logic' : '+ Add Skip Logic'}
          </button>

          {showSkipLogic && (
            <div style={{ marginTop: '16px', padding: '16px', background: '#fff', borderRadius: '8px', border: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: '13px', fontWeight: '600', color: '#111827', marginBottom: '12px' }}>
                Skip Logic Conditions
              </div>

              {(step.skip_logic?.conditions || []).map((condition, idx) => (
                <div key={idx} style={{ marginBottom: '12px', padding: '12px', background: '#f9fafb', borderRadius: '6px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr auto', gap: '8px', alignItems: 'end' }}>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#6b7280' }}>
                        If Step
                      </label>
                      <select
                        value={condition.source_step_id || ''}
                        onChange={(e) => updateCondition(idx, 'source_step_id', e.target.value)}
                        style={{
                          width: '100%', padding: '6px 8px', borderRadius: '4px', border: '1px solid #e5e7eb',
                          fontSize: '13px', boxSizing: 'border-box'
                        }}
                      >
                        <option value="">Select step</option>
                        {previousSteps.map(s => (
                          <option key={s.id} value={s.id}>
                            Step {s.step_order + 1}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#6b7280' }}>
                        Operator
                      </label>
                      <select
                        value={condition.operator || '='}
                        onChange={(e) => updateCondition(idx, 'operator', e.target.value)}
                        style={{
                          width: '100%', padding: '6px 8px', borderRadius: '4px', border: '1px solid #e5e7eb',
                          fontSize: '13px', boxSizing: 'border-box'
                        }}
                      >
                        <option value="<">{'<'}</option>
                        <option value="<=">{'<='}</option>
                        <option value="=">=</option>
                        <option value=">=">{'>='}</option>
                        <option value=">">{'>'}</option>
                        <option value="!=">!=</option>
                        <option value="contains">contains</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#6b7280' }}>
                        Value
                      </label>
                      <input
                        type="text"
                        value={condition.value || ''}
                        onChange={(e) => updateCondition(idx, 'value', e.target.value)}
                        style={{
                          width: '100%', padding: '6px 8px', borderRadius: '4px', border: '1px solid #e5e7eb',
                          fontSize: '13px', boxSizing: 'border-box'
                        }}
                        placeholder="Value"
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#6b7280' }}>
                        Action
                      </label>
                      <select
                        value={condition.action || 'show'}
                        onChange={(e) => updateCondition(idx, 'action', e.target.value)}
                        style={{
                          width: '100%', padding: '6px 8px', borderRadius: '4px', border: '1px solid #e5e7eb',
                          fontSize: '13px', boxSizing: 'border-box'
                        }}
                      >
                        <option value="show">Show</option>
                        <option value="hide">Hide</option>
                      </select>
                    </div>
                    <button
                      onClick={() => removeCondition(idx)}
                      style={{
                        background: '#fee2e2', border: 'none', borderRadius: '4px', padding: '6px 10px',
                        cursor: 'pointer', color: '#dc2626', fontSize: '14px'
                      }}
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}

              <button
                onClick={addCondition}
                style={{
                  background: '#f3f4f6', border: 'none', borderRadius: '6px', padding: '8px 16px',
                  cursor: 'pointer', color: '#374151', fontWeight: '600', fontSize: '13px', width: '100%',
                  marginBottom: '12px'
                }}
              >
                + Add Condition
              </button>

              {(step.skip_logic?.conditions || []).length > 1 && (
                <div>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: '500', color: '#374151' }}>
                    Logic
                  </label>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                      <input
                        type="radio"
                        checked={(step.skip_logic?.logic || 'AND') === 'AND'}
                        onChange={() => updateSkipLogic({ ...step.skip_logic, logic: 'AND' })}
                      />
                      AND (all must match)
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}>
                      <input
                        type="radio"
                        checked={(step.skip_logic?.logic || 'AND') === 'OR'}
                        onChange={() => updateSkipLogic({ ...step.skip_logic, logic: 'OR' })}
                      />
                      OR (any can match)
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// --- PREVIEW COMPONENT ---
const SurveyPreview = ({ formData, steps, isMobile }) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const currentStep = steps[currentStepIndex];

  const pos = formData.position || 'bottom_right';
  const background = formData.background || 'faded';

  const getNPSButtonStyle = (index) => {
    const colors = {
      colorful: ['#ef4444', '#f97316', '#fb923c', '#fbbf24', '#facc15', '#fde047', '#d9f99d', '#86efac', '#34d399', '#22c55e', '#16a34a'],
      minimal: Array(11).fill('#ffffff')
    };
    const npsStyle = formData.nps_style || 'colorful';
    const bgColor = colors[npsStyle][index];
    return {
      background: bgColor,
      color: npsStyle === 'colorful' ? '#fff' : '#374151',
      border: npsStyle === 'minimal' ? '1px solid #e5e7eb' : 'none'
    };
  };

  let containerStyle = {
    position: 'absolute', background: '#fff', color: '#1f2937', zIndex: 20,
    fontFamily: '"Inter", sans-serif', boxShadow: '0 40px 80px -20px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(0,0,0,0.03)',
    overflow: 'hidden', transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)', boxSizing: 'border-box'
  };

  if (isMobile) {
    Object.assign(containerStyle, { bottom: 0, left: 0, right: 0, width: '100%', borderRadius: '32px 32px 0 0', padding: '24px', transform: 'none' });
  } else {
    Object.assign(containerStyle, { width: '400px', borderRadius: '32px', padding: '32px' });
    if (pos === 'bottom_right') { containerStyle.bottom = '40px'; containerStyle.right = '40px'; }
    else if (pos === 'bottom_left') { containerStyle.bottom = '40px'; containerStyle.left = '40px'; }
    else if (pos === 'top_right') { containerStyle.top = '40px'; containerStyle.right = '40px'; }
    else if (pos === 'top_left') { containerStyle.top = '40px'; containerStyle.left = '40px'; }
    else if (pos === 'center') { containerStyle.top = '50%'; containerStyle.left = '50%'; containerStyle.transform = 'translate(-50%, -50%)'; containerStyle.boxShadow = '0 50px 100px -20px rgba(0, 0, 0, 0.25)'; }
  }

  let overlayStyle = null;
  if (background === 'faded') {
    overlayStyle = { background: 'rgba(0, 0, 0, 0.2)' };
  } else if (background === 'blur') {
    overlayStyle = { backdropFilter: 'blur(8px)', background: 'rgba(0, 0, 0, 0.1)' };
  } else if (background === 'solid') {
    overlayStyle = { background: 'rgba(0, 0, 0, 0.5)' };
  }

  const renderStepContent = () => {
    if (!currentStep) return <div style={{ fontSize: '14px', color: '#6b7280' }}>Add a step to preview</div>;

    switch (currentStep.module_type) {
      case 'nps':
        return (
          <>
            <div style={{ fontSize: '16px', color: '#4b5563', marginBottom: '24px', lineHeight: 1.5, fontWeight: 500 }}>
              {currentStep.config?.question_text || 'How likely are you to recommend us?'}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '4px' }}>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => {
                const buttonStyle = getNPSButtonStyle(i);
                return (
                  <div key={i} style={{
                    flex: 1,
                    aspectRatio: isMobile ? '0.85' : '0.7',
                    ...buttonStyle,
                    borderRadius: '12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: '16px',
                    cursor: 'pointer',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                  }}>{i}</div>
                );
              })}
            </div>
            {(currentStep.config?.min_label || currentStep.config?.max_label) && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', fontSize: '12px', color: '#6b7280' }}>
                <span>{currentStep.config?.min_label || ''}</span>
                <span>{currentStep.config?.max_label || ''}</span>
              </div>
            )}
          </>
        );

      case 'text':
        return (
          <>
            <div style={{ fontSize: '16px', color: '#4b5563', marginBottom: '24px', lineHeight: 1.5, fontWeight: 500 }}>
              {currentStep.config?.question_text || 'What\'s on your mind?'}
            </div>
            <textarea
              readOnly
              rows={3}
              style={{
                width: '100%', padding: '16px', borderRadius: '12px', border: '1px solid #e5e7eb',
                marginBottom: '16px', background: '#f9fafb', fontSize: '15px', boxSizing: 'border-box'
              }}
              placeholder={currentStep.config?.placeholder || 'Type here...'}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button style={{
                background: '#111827', color: 'white', border: 'none', padding: '12px 24px',
                borderRadius: '10px', fontWeight: 600, fontSize: '14px', cursor: 'pointer'
              }}>
                Continue
              </button>
            </div>
          </>
        );

      case 'multiple_choice':
        return (
          <>
            <div style={{ fontSize: '16px', color: '#4b5563', marginBottom: '24px', lineHeight: 1.5, fontWeight: 500 }}>
              {currentStep.config?.question_text || 'Choose an option'}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {(currentStep.config?.options || ['Option 1', 'Option 2', 'Option 3']).map((option, idx) => (
                <div key={idx} style={{
                  padding: '14px 16px', border: '1px solid #e5e7eb', borderRadius: '10px',
                  cursor: 'pointer', background: '#fff', fontSize: '14px', fontWeight: 500,
                  transition: 'all 0.2s'
                }}>
                  {option || `Option ${idx + 1}`}
                </div>
              ))}
            </div>
          </>
        );

      case 'rating':
        return (
          <>
            <div style={{ fontSize: '16px', color: '#4b5563', marginBottom: '24px', lineHeight: 1.5, fontWeight: 500 }}>
              {currentStep.config?.question_text || 'How would you rate your experience?'}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', fontSize: '48px' }}>
              {['😞', '😕', '😐', '🙂', '😄'].map((emoji, idx) => (
                <div key={idx} style={{ cursor: 'pointer', transition: 'transform 0.2s' }}>
                  {emoji}
                </div>
              ))}
            </div>
          </>
        );

      case 'thank_you':
        return (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎉</div>
            <div style={{ fontSize: '22px', fontWeight: 700, color: '#111827', marginBottom: '12px' }}>
              {currentStep.config?.title || 'Thank you!'}
            </div>
            <div style={{ fontSize: '15px', color: '#6b7280', lineHeight: 1.6 }}>
              {currentStep.config?.message || 'Your feedback helps us improve'}
            </div>
          </div>
        );

      default:
        return <div>Unknown module type</div>;
    }
  };

  return (
    <>
      <div style={{ position: 'absolute', top: '20px', left: '20px', right: '20px', bottom: '20px', zIndex: 1 }}>
        <div style={{ opacity: 0.3, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ background: '#d1d5db', height: '40px', borderRadius: '8px', width: '200px' }}></div>
          <div style={{ background: '#e5e7eb', height: '20px', borderRadius: '4px', width: '70%' }}></div>
          <div style={{ background: '#e5e7eb', height: '20px', borderRadius: '4px', width: '90%' }}></div>
          <div style={{ background: '#e5e7eb', height: '20px', borderRadius: '4px', width: '60%' }}></div>
          <div style={{ marginTop: '20px', display: 'flex', gap: '12px' }}>
            <div style={{ background: '#e5e7eb', height: '100px', borderRadius: '8px', flex: 1 }}></div>
            <div style={{ background: '#e5e7eb', height: '100px', borderRadius: '8px', flex: 1 }}></div>
            <div style={{ background: '#e5e7eb', height: '100px', borderRadius: '8px', flex: 1 }}></div>
          </div>
        </div>
      </div>

      {background !== 'none' && overlayStyle && (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 10, ...overlayStyle }}></div>
      )}

      <div style={containerStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
          <div style={{ fontWeight: 700, fontSize: '22px', color: '#111827', lineHeight: 1.3, letterSpacing: '-0.02em' }}>
            {formData.modal_title || 'We value your feedback'}
          </div>
          <div style={{ color: '#9ca3af', cursor: 'pointer', padding: '4px' }}>✕</div>
        </div>

        {renderStepContent()}

        {steps.length > 1 && (
          <div style={{ marginTop: '20px', display: 'flex', gap: '8px', justifyContent: 'center', alignItems: 'center' }}>
            {currentStepIndex > 0 && (
              <button
                onClick={() => setCurrentStepIndex(currentStepIndex - 1)}
                style={{
                  background: '#f3f4f6', border: 'none', borderRadius: '6px', padding: '6px 12px',
                  cursor: 'pointer', fontSize: '12px', fontWeight: '600', color: '#374151'
                }}
              >
                ← Previous
              </button>
            )}
            <div style={{ fontSize: '12px', color: '#9ca3af' }}>
              Step {currentStepIndex + 1} of {steps.length}
            </div>
            {currentStepIndex < steps.length - 1 && (
              <button
                onClick={() => setCurrentStepIndex(currentStepIndex + 1)}
                style={{
                  background: '#f3f4f6', border: 'none', borderRadius: '6px', padding: '6px 12px',
                  cursor: 'pointer', fontSize: '12px', fontWeight: '600', color: '#374151'
                }}
              >
                Next →
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
};

// --- MAIN APP ---
function App() {
  const [session, setSession] = useState(null)

  useEffect(() => {
    if (!document.getElementById('app-font')) {
      const link = document.createElement('link'); link.id = 'app-font'; link.rel = 'stylesheet'; link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap'; document.head.appendChild(link);
    }
    document.body.style.margin = '0'; document.body.style.backgroundColor = '#ffffff';
    document.documentElement.style.width = '100%'; document.body.style.width = '100%';
    const root = document.getElementById('root'); if (root) { root.style.width = '100%'; root.style.maxWidth = 'none'; root.style.margin = '0'; root.style.padding = '0'; }

    supabase.auth.getSession().then(({ data: { session } }) => setSession(session))
    supabase.auth.onAuthStateChange((_event, session) => setSession(session))
  }, [])

  if (!session) return <Auth />
  return <Dashboard session={session} />
}

function Dashboard({ session }) {
  const [view, setView] = useState('surveys')
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [previewDevice, setPreviewDevice] = useState('desktop')
  const [accountId, setAccountId] = useState(null)
  const [loadingAccount, setLoadingAccount] = useState(true)

  // Data
  const [surveys, setSurveys] = useState([])
  const [selectedSurvey, setSelectedSurvey] = useState(null)
  const [steps, setSteps] = useState([])
  const [responses, setResponses] = useState([])
  const [loadingResponses, setLoadingResponses] = useState(false)

  // Editor State
  const [editingSurveyId, setEditingSurveyId] = useState(null)
  const [editorTab, setEditorTab] = useState('design')
  const [toastMsg, setToastMsg] = useState(null)
  const [surveyToDelete, setSurveyToDelete] = useState(null)
  const [showSurveyTypeModal, setShowSurveyTypeModal] = useState(false)
  const [showModulePicker, setShowModulePicker] = useState(false)
  const [editingStepId, setEditingStepId] = useState(null)

  const [formData, setFormData] = useState({
    name: '',
    position: 'bottom_right',
    background: 'faded',
    nps_style: 'colorful',
    modal_title: 'We value your feedback',
    status: 'draft',
    frequency: 'once',
    url_rule_type: 'contains',
    url_rule_value: ''
  })

  const [initialFormData, setInitialFormData] = useState(null)
  const [initialSteps, setInitialSteps] = useState(null)
  const [isPublishing, setIsPublishing] = useState(false)

  const autoSaveTimeoutRef = useRef(null);
  const getHeaders = () => ({ 'Content-Type': 'application/json', 'x-account-id': accountId })

  // DnD Kit sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Fetch account ID from backend
  useEffect(() => {
    const fetchAccount = async () => {
      try {
        const { data: { session: currentSession } } = await supabase.auth.getSession()
        if (!currentSession) return

        const response = await fetch('http://localhost:8080/auth/me', {
          headers: {
            'Authorization': `Bearer ${currentSession.access_token}`
          }
        })

        if (response.ok) {
          const accountData = await response.json()
          setAccountId(accountData.id)
        } else {
          console.error('Failed to fetch account')
        }
      } catch (error) {
        console.error('Error fetching account:', error)
      } finally {
        setLoadingAccount(false)
      }
    }

    fetchAccount()
  }, [])

  // Fetch surveys when accountId is available
  useEffect(() => {
    if (accountId) {
      fetchSurveys()
    }
  }, [accountId])

  // --- API ---
  const fetchSurveys = () => {
    fetch(`http://localhost:8080/api/surveys?t=${Date.now()}`, { headers: getHeaders() })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setSurveys(data);
        } else {
          console.error('Surveys API did not return an array:', data);
          setSurveys([]);
        }
      })
      .catch(err => {
        console.error('Error fetching surveys:', err);
        setSurveys([]);
      });
  }

  const loadResults = async (survey) => {
    try {
      setLoadingResponses(true);
      setSelectedSurvey(survey);
      setResponses([]);
      setView('results_detail');

      const surveyRes = await fetch(`http://localhost:8080/api/surveys/${survey.id}`, { headers: getHeaders() })
      const surveyData = await surveyRes.json()
      const responsesRes = await fetch(`http://localhost:8080/api/surveys/${survey.id}/responses`, { headers: getHeaders() })
      const responsesData = await responsesRes.json()

      setSteps(surveyData.steps || []);
      setResponses(responsesData);
    } catch (error) {
      console.error(error);
      alert("Could not load data");
      setView('responses');
    } finally {
      setLoadingResponses(false);
    }
  }

  const handleDelete = async () => {
    if (!surveyToDelete) return;
    try {
      await fetch(`http://localhost:8080/api/surveys/${surveyToDelete.id}`, { method: 'DELETE', headers: getHeaders() })
      setSurveyToDelete(null); fetchSurveys(); showToast('Survey deleted')
    } catch (e) { alert('Error deleting') }
  }

  const saveSurvey = async (data, stepsData, isAutoSave = false) => {
    // Validation: Must have at least 1 required step
    const hasRequiredStep = stepsData.some(s => s.is_required);
    if (!hasRequiredStep && !isAutoSave) {
      showToast('Survey must have at least 1 required step');
      return null;
    }

    const method = editingSurveyId ? 'PUT' : 'POST';
    const url = editingSurveyId ? `http://localhost:8080/api/surveys/${editingSurveyId}` : 'http://localhost:8080/api/surveys';

    // Renumber steps by step_order
    const numberedSteps = stepsData.map((step, idx) => ({
      ...step,
      step_order: idx
    }));

    const payload = { ...data, steps: numberedSteps };

    try {
      const res = await fetch(url, { method, headers: getHeaders(), body: JSON.stringify(payload) });
      if (!res.ok) throw new Error('Failed');
      const savedSurvey = await res.json();
      if (!editingSurveyId) setEditingSurveyId(savedSurvey.id);
      if (isAutoSave) showToast('Survey saved as draft');
      return savedSurvey;
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  // Auto Save
  useEffect(() => {
    if (view !== 'editor') return;
    if (!formData.name) return;
    if (!initialFormData || !initialSteps) return;

    const dataChanged = JSON.stringify(formData) !== JSON.stringify(initialFormData);
    const stepsChanged = JSON.stringify(steps) !== JSON.stringify(initialSteps);

    if (!dataChanged && !stepsChanged) return;

    if (autoSaveTimeoutRef.current) clearTimeout(autoSaveTimeoutRef.current);
    autoSaveTimeoutRef.current = setTimeout(() => {
      saveSurvey(formData, steps, true);
    }, 2000);
    return () => clearTimeout(autoSaveTimeoutRef.current);
  }, [formData, steps, initialFormData, initialSteps, view]);

  // --- HANDLERS ---
  const createSurveyFromTemplate = (template) => {
    setShowSurveyTypeModal(false);

    let newSteps = [];
    if (template === 'nps') {
      newSteps = [
        {
          id: 'temp-' + Date.now() + '-1',
          module_type: 'nps',
          config: {
            question_text: 'How likely are you to recommend us to a friend or colleague?',
            min_label: 'Not likely',
            max_label: 'Very likely'
          },
          is_required: true,
          skip_logic: null,
          step_order: 0
        },
        {
          id: 'temp-' + Date.now() + '-2',
          module_type: 'thank_you',
          config: {
            title: 'Thank you!',
            message: 'Your feedback helps us improve'
          },
          is_required: false,
          skip_logic: null,
          step_order: 1
        }
      ];
    } else if (template === 'feedback') {
      newSteps = [
        {
          id: 'temp-' + Date.now() + '-1',
          module_type: 'text',
          config: {
            question_text: 'What\'s on your mind?',
            placeholder: 'Type here...'
          },
          is_required: true,
          skip_logic: null,
          step_order: 0
        },
        {
          id: 'temp-' + Date.now() + '-2',
          module_type: 'thank_you',
          config: {
            title: 'Thank you!',
            message: 'Your feedback helps us improve'
          },
          is_required: false,
          skip_logic: null,
          step_order: 1
        }
      ];
    }

    setSteps(newSteps);
    setEditingStepId(newSteps[0].id);
    const data = {
      name: '',
      position: 'bottom_right',
      background: 'faded',
      nps_style: 'colorful',
      modal_title: 'We value your feedback',
      status: 'draft',
      frequency: 'once',
      url_rule_type: 'contains',
      url_rule_value: ''
    };
    setFormData(data);
    setInitialFormData(JSON.parse(JSON.stringify(data)));
    setInitialSteps(JSON.parse(JSON.stringify(newSteps)));
    setEditingSurveyId(null);
    setView('editor');
  };

  const openEditor = async (survey = null) => {
    setEditorTab('design');
    if (survey) {
      setEditingSurveyId(survey.id);

      // Fetch full survey with steps
      try {
        const res = await fetch(`http://localhost:8080/api/surveys/${survey.id}`, { headers: getHeaders() });
        const surveyData = await res.json();

        const data = {
          name: surveyData.name,
          position: surveyData.position || 'bottom_right',
          background: surveyData.background || 'faded',
          nps_style: surveyData.nps_style || 'colorful',
          modal_title: surveyData.modal_title || 'We value your feedback',
          status: surveyData.status,
          frequency: surveyData.frequency || 'once',
          url_rule_type: surveyData.url_rule_type || 'contains',
          url_rule_value: surveyData.url_rule_value || ''
        };

        const surveySteps = surveyData.steps || [];
        setSteps(surveySteps);
        setEditingStepId(surveySteps.length > 0 ? surveySteps[0].id : null);
        setFormData(data);
        setInitialFormData(JSON.parse(JSON.stringify(data)));
        setInitialSteps(JSON.parse(JSON.stringify(surveySteps)));
      } catch (e) {
        console.error('Error loading survey:', e);
      }
    } else {
      setShowSurveyTypeModal(true);
      return;
    }
    setView('editor');
  }

  const handlePublishToggle = async () => {
    const newStatus = formData.status === 'active' ? 'draft' : 'active';

    if (newStatus === 'active' && !formData.name.trim()) {
      alert('Please enter a survey name before publishing');
      return;
    }

    const hasRequiredStep = steps.some(s => s.is_required);
    if (newStatus === 'active' && !hasRequiredStep) {
      showToast('Cannot publish: Survey must have at least 1 required step');
      return;
    }

    const updatedData = { ...formData, status: newStatus };

    setIsPublishing(true);
    setFormData(updatedData);
    await saveSurvey(updatedData, steps, false);
    setIsPublishing(false);

    showToast(newStatus === 'active' ? 'Survey Published!' : 'Survey Unpublished');
    setInitialFormData(JSON.parse(JSON.stringify(updatedData)));
    setInitialSteps(JSON.parse(JSON.stringify(steps)));
  }

  const handleUpdate = async () => {
    const hasRequiredStep = steps.some(s => s.is_required);
    if (!hasRequiredStep) {
      showToast('Survey must have at least 1 required step');
      return;
    }

    setIsPublishing(true);
    await saveSurvey(formData, steps, false);
    setIsPublishing(false);
    showToast('Changes saved');
    setInitialFormData(JSON.parse(JSON.stringify(formData)));
    setInitialSteps(JSON.parse(JSON.stringify(steps)));
  }

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  }

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setSteps((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const addStep = (moduleType) => {
    const newStep = {
      id: 'temp-' + Date.now(),
      module_type: moduleType,
      config: {},
      is_required: false,
      skip_logic: null,
      step_order: steps.length
    };

    // Set default config based on module type
    if (moduleType === 'nps') {
      newStep.config = { question_text: 'How likely are you to recommend us?', min_label: '', max_label: '' };
    } else if (moduleType === 'text') {
      newStep.config = { question_text: 'What\'s on your mind?', placeholder: 'Type here...' };
    } else if (moduleType === 'multiple_choice') {
      newStep.config = { question_text: 'Choose an option', options: ['Option 1', 'Option 2'] };
    } else if (moduleType === 'rating') {
      newStep.config = { question_text: 'How would you rate your experience?' };
    } else if (moduleType === 'thank_you') {
      newStep.config = { title: 'Thank you!', message: 'Your feedback helps us improve' };
    }

    setSteps([...steps, newStep]);
    setEditingStepId(newStep.id);
    setShowModulePicker(false);
  };

  const deleteStep = (stepId) => {
    setSteps(steps.filter(s => s.id !== stepId));
    if (editingStepId === stepId) {
      setEditingStepId(steps.length > 1 ? steps[0].id : null);
    }
  };

  const updateStep = (updatedStep) => {
    setSteps(steps.map(s => s.id === updatedStep.id ? updatedStep : s));
  };

  // --- ANALYTICS ---
  const calculateAnalytics = () => {
    const npsStep = steps.find(s => s.module_type === 'nps');
    if (!npsStep) return null;

    const scores = responses.map(r => r.answers && r.answers[npsStep.id]).filter(val => val != null).map(Number);
    if (scores.length === 0) return null;

    const sum = scores.reduce((a, b) => a + b, 0);
    const avg = (sum / scores.length).toFixed(1);
    const promoters = scores.filter(s => s >= 9).length;
    const detractors = scores.filter(s => s <= 6).length;
    const npsScore = Math.round(((promoters - detractors) / scores.length) * 100);

    let label = 'Neutral';
    let color = '#eab308';
    if (npsScore > 0) { label = 'Good'; color = '#2563eb'; }
    if (npsScore >= 50) { label = 'Excellent'; color = '#16a34a'; }
    if (npsScore < 0) { label = 'Poor'; color = '#dc2626'; }

    return { avg, npsScore, label, color, count: scores.length }
  }
  const analytics = view === 'results_detail' ? calculateAnalytics() : null;

  // --- STYLES ---
  const SIDEBAR_WIDTH = 240;
  const layoutStyle = { display: 'flex', minHeight: '100vh', background: '#F8F8F8', fontFamily: '"Inter", sans-serif', color: '#111827', width: '100%' }
  const sidebarStyle = { width: `${SIDEBAR_WIDTH}px`, borderRight: '1px solid #e5e7eb', padding: '40px 32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'fixed', top: 0, bottom: 0, left: 0, background: '#FAF7F4', zIndex: 10, boxSizing: 'border-box' }
  const mainStyle = { marginLeft: `${SIDEBAR_WIDTH}px`, width: `calc(100% - ${SIDEBAR_WIDTH}px)`, padding: view === 'editor' ? '0' : '40px 60px', boxSizing: 'border-box', height: '100vh', overflowY: view === 'editor' ? 'hidden' : 'auto', background: view === 'editor' ? '#FAF7F4' : '#F8F8F8' }
  const cardStyle = { background: 'white', borderRadius: '16px', padding: '32px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #f0f0f0', cursor: 'pointer', transition: 'all 0.15s ease', display: 'flex', flexDirection: 'column', gap: '16px', position: 'relative' }

  const tabBtnStyle = (active) => ({
    padding: '12px 24px',
    border: 'none',
    color: active ? '#111827' : '#6b7280',
    fontWeight: '600',
    fontSize: '14px',
    cursor: 'pointer',
    background: active ? '#C7D2FE' : 'transparent',
    borderRadius: '8px',
    transition: 'all 0.2s ease'
  })

  const editingStep = steps.find(s => s.id === editingStepId);

  return (
    <div style={layoutStyle}>
      {toastMsg && <Toast message={toastMsg} />}
      {surveyToDelete && <DeleteModal onConfirm={handleDelete} onCancel={() => setSurveyToDelete(null)} />}
      {showSurveyTypeModal && <SurveyTypeModal onSelect={createSurveyFromTemplate} onCancel={() => setShowSurveyTypeModal(false)} />}
      {showModulePicker && <ModulePickerModal onSelect={addStep} onCancel={() => setShowModulePicker(false)} />}

      {/* SIDEBAR */}
      <aside style={sidebarStyle}>
        <div>
          <div style={{marginBottom: '48px'}}>
            <img src="/sirvey.svg" alt="Sirvey" style={{ height: '32px', width: 'auto' }} />
          </div>
          <nav>
            {['surveys', 'responses', 'integrations'].map(item => (
              <div
                key={item}
                onClick={() => setView(item)}
                style={{
                  display: 'block',
                  padding: '12px 16px',
                  fontSize: '15px',
                  color: view === item || (item === 'surveys' && view === 'editor') ? '#111827' : '#64748b',
                  fontWeight: view === item || (item === 'surveys' && view === 'editor') ? '600' : '400',
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                  background: view === item || (item === 'surveys' && view === 'editor') ? '#C7D2FE' : 'transparent',
                  borderRadius: '8px',
                  marginBottom: '4px',
                  transition: 'all 0.2s ease'
                }}
              >
                {item}
              </div>
            ))}
          </nav>
        </div>
        <div style={{paddingTop: '20px', borderTop: '1px solid #f3f4f6', cursor:'pointer', position:'relative'}} onClick={() => setShowUserMenu(!showUserMenu)}>
          <div style={{fontSize:'14px', fontWeight:'500', display:'flex', alignItems:'center', gap:'10px'}}>
            <div style={{width:'32px', height:'32px', borderRadius:'50%', background:'#111827', color:'white', fontSize:'12px', display:'flex', alignItems:'center', justifyContent:'center'}}>{session.user.email[0].toUpperCase()}</div>
            <div style={{overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:'140px', color:'#111827'}}>{session.user.email.split('@')[0]}</div>
          </div>
          {showUserMenu && (
            <div style={{position:'absolute', bottom:'60px', left:'0', width:'280px', background:'white', border:'1px solid #e5e7eb', borderRadius:'12px', boxShadow:'0 10px 30px -5px rgba(0,0,0,0.1)', padding:'8px 0', zIndex:50}}>
              <div style={{padding:'12px 20px', borderBottom:'1px solid #f3f4f6'}}>
                <div style={{fontSize:'12px', color:'#6b7280', marginBottom:'6px', fontWeight:'500'}}>Account ID</div>
                <div style={{display:'flex', alignItems:'center', gap:'8px'}}>
                  <code style={{fontSize:'11px', color:'#374151', background:'#f9fafb', padding:'4px 8px', borderRadius:'4px', flex:1, overflow:'hidden', textOverflow:'ellipsis', fontFamily:'monospace'}}>{accountId || 'Loading...'}</code>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (accountId) {
                        navigator.clipboard.writeText(accountId);
                        showToast('Account ID copied!');
                      }
                    }}
                    style={{background:'#f3f4f6', border:'none', borderRadius:'6px', padding:'6px 10px', cursor:'pointer', fontSize:'12px', color:'#374151', fontWeight:'500'}}
                    onMouseEnter={(e) => e.target.style.background = '#e5e7eb'}
                    onMouseLeave={(e) => e.target.style.background = '#f3f4f6'}
                  >
                    Copy
                  </button>
                </div>
              </div>
              <div style={{padding:'10px 20px', fontSize:'14px', color:'#ef4444', cursor:'pointer'}} onClick={() => supabase.auth.signOut()}>Log Out</div>
            </div>
          )}
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main style={mainStyle}>

        {/* === SURVEYS LIST === */}
        {view === 'surveys' && (
          <>
            <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'60px', paddingRight:'48px'}}>
              <h1 style={{fontSize: '42px', fontWeight: '600', letterSpacing: '-0.02em', color: '#111827', margin: 0, lineHeight: 1}}>Surveys</h1>
              <button onClick={() => openEditor(null)} style={{background:'#111827', color:'white', border:'none', padding:'14px 24px', borderRadius:'8px', fontWeight:'600', cursor:'pointer', fontSize:'14px', marginTop: '4px'}}>+ Create Survey</button>
            </div>
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(300px, 1fr))', gap:'24px', paddingRight:'48px'}}>
              {surveys.map(s => (
                <div key={s.id} style={cardStyle} onClick={() => openEditor(s)}>
                  <div style={{position:'absolute', top:'16px', right:'16px', zIndex:5}} onClick={(e) => { e.stopPropagation(); setSurveyToDelete(s); }}>
                    <div style={{padding:'4px 8px', color:'#cbd5e1', fontSize:'18px', fontWeight:'bold', cursor:'pointer'}}>⋮</div>
                  </div>
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'start'}}>
                    <div style={{width:'48px', height:'48px', borderRadius:'10px', background: s.primary_color || '#111827', display:'flex', alignItems:'center', justifyContent:'center', color:'white', fontSize:'22px'}}>📊</div>
                    <span style={{fontSize:'11px', fontWeight:'600', textTransform:'capitalize', color: s.status === 'active' ? '#16a34a' : '#f59e0b', background: s.status === 'active' ? '#dcfce7' : '#fef3c7', padding:'6px 12px', borderRadius:'6px', display:'flex', alignItems:'center', gap:'6px'}}>
                      <span style={{width:'6px', height:'6px', borderRadius:'50%', background: s.status === 'active' ? '#16a34a' : '#f59e0b'}}></span>
                      {s.status === 'active' ? 'Live' : 'Draft'}
                    </span>
                  </div>
                  <div>
                    <h3 style={{ margin: '0 0 6px 0', fontSize: '18px', fontWeight: '600', color: '#111827' }}>{s.name}</h3>
                    <p style={{ margin: 0, fontSize: '14px', color: '#6b7280' }}>Created {new Date(s.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* === EDITOR (SPLIT SCREEN) === */}
        {view === 'editor' && (
          <div style={{display:'grid', gridTemplateColumns:'420px 1fr', height:'100vh'}}>
            {/* Left: Editor Panel */}
            <div style={{background:'white', borderRight:'1px solid #e5e7eb', padding:'32px 32px 40px 32px', overflowY:'auto', display:'flex', flexDirection:'column'}}>
              <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'8px'}}>
                <div style={{display:'flex', alignItems:'center', gap:'8px', cursor:'pointer', color:'#64748b', fontSize:'14px', fontWeight:500}} onClick={() => { setView('surveys'); fetchSurveys(); }}>
                  <span>←</span>
                </div>
              </div>
              <h2 style={{fontSize:'24px', fontWeight:'600', margin:'0 0 4px 0', color:'#111827'}}>{formData.name || 'New Survey'}</h2>
              <p style={{fontSize:'13px', color:'#9ca3af', margin:'0 0 20px 0'}}>Embeddable Survey</p>

              {/* Status and Publish/Unpublish */}
              <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'24px'}}>
                <div style={{display:'flex', alignItems:'center', gap:'8px'}}>
                  <span style={{width:'8px', height:'8px', borderRadius:'50%', background: formData.status === 'active' ? '#16a34a' : '#6b7280'}}></span>
                  <span style={{fontSize:'14px', fontWeight:'500', color:'#111827'}}>{formData.status === 'active' ? 'Live' : 'Draft'}</span>
                </div>
                {formData.status === 'active' && (
                  <button onClick={handlePublishToggle} style={{background:'transparent', border:'none', color:'#3b82f6', fontSize:'14px', fontWeight:'500', cursor:'pointer', padding:0}}>Unpublish</button>
                )}
              </div>

              {/* TABS */}
              <div style={{display:'flex', gap:'8px', marginBottom:'32px'}}>
                <button style={tabBtnStyle(editorTab === 'design')} onClick={() => setEditorTab('design')}>Design</button>
                <button style={tabBtnStyle(editorTab === 'rules')} onClick={() => setEditorTab('rules')}>Rules</button>
              </div>

              {/* DESIGN TAB */}
              {editorTab === 'design' && (
                <div style={{flex: 1, display: 'flex', flexDirection: 'column'}}>
                  <form onSubmit={e => e.preventDefault()}>
                    <StyledInput
                      label="Survey name"
                      value={formData.name}
                      onChange={e => setFormData({...formData, name: e.target.value})}
                      placeholder="Value"
                    />

                    <StyledSelect
                      label="Position"
                      value={formData.position}
                      onChange={e => setFormData({...formData, position: e.target.value})}
                    >
                      <option value="bottom_right">Bottom right</option>
                      <option value="bottom_left">Bottom left</option>
                      <option value="top_right">Top right</option>
                      <option value="top_left">Top left</option>
                      <option value="center">Center</option>
                    </StyledSelect>

                    <StyledSelect
                      label="Background"
                      value={formData.background || 'faded'}
                      onChange={e => setFormData({...formData, background: e.target.value})}
                    >
                      <option value="faded">Faded</option>
                      <option value="blur">Blur</option>
                      <option value="solid">Solid</option>
                      <option value="none">None</option>
                    </StyledSelect>

                    <StyledSelect
                      label="NPS Style"
                      value={formData.nps_style || 'colorful'}
                      onChange={e => setFormData({...formData, nps_style: e.target.value})}
                    >
                      <option value="colorful">Colorful</option>
                      <option value="minimal">Minimal</option>
                    </StyledSelect>

                    <StyledInput
                      label="Modal title"
                      value={formData.modal_title || 'We value your feedback'}
                      onChange={e => setFormData({...formData, modal_title: e.target.value})}
                      placeholder="We value your feedback"
                    />
                  </form>

                  {/* STEPS SECTION */}
                  <div style={{marginTop: '32px', paddingTop: '32px', borderTop: '1px solid #e5e7eb'}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px'}}>
                      <h3 style={{fontSize: '16px', fontWeight: '600', margin: 0, color: '#111827'}}>Survey Steps</h3>
                      <button
                        onClick={() => setShowModulePicker(true)}
                        style={{
                          background: '#111827', color: 'white', border: 'none', padding: '8px 16px',
                          borderRadius: '6px', fontWeight: '600', cursor: 'pointer', fontSize: '13px'
                        }}
                      >
                        + Add Step
                      </button>
                    </div>

                    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                      <SortableContext items={steps.map(s => s.id)} strategy={verticalListSortingStrategy}>
                        {steps.map((step, index) => (
                          <SortableStepCard
                            key={step.id}
                            step={step}
                            index={index}
                            onDelete={() => deleteStep(step.id)}
                            onEdit={() => setEditingStepId(step.id)}
                            isEditing={editingStepId === step.id}
                          />
                        ))}
                      </SortableContext>
                    </DndContext>

                    {steps.length === 0 && (
                      <div style={{
                        padding: '40px 20px', textAlign: 'center', color: '#9ca3af',
                        border: '2px dashed #e5e7eb', borderRadius: '12px'
                      }}>
                        <div style={{fontSize: '14px', marginBottom: '12px'}}>No steps yet</div>
                        <button
                          onClick={() => setShowModulePicker(true)}
                          style={{
                            background: '#f3f4f6', border: 'none', borderRadius: '6px', padding: '10px 20px',
                            cursor: 'pointer', fontWeight: '600', fontSize: '14px', color: '#374151'
                          }}
                        >
                          Add your first step
                        </button>
                      </div>
                    )}

                    {/* Step Configuration */}
                    {editingStep && (
                      <StepConfigForm
                        step={editingStep}
                        onChange={updateStep}
                        allSteps={steps}
                      />
                    )}
                  </div>
                </div>
              )}

              {/* RULES TAB */}
              {editorTab === 'rules' && (
                <div>
                  <h3 style={{fontSize:'16px', marginBottom:'24px', fontWeight:600}}>Trigger Logic</h3>
                  <div style={{marginBottom:'24px'}}>
                    <label style={{display:'block', marginBottom:'8px', fontSize:'11px', fontWeight:'700', color:'#64748b', textTransform:'uppercase'}}>Frequency</label>
                    <div style={{display:'flex', gap:'16px'}}>
                      <label style={{display:'flex', alignItems:'center', gap:'8px', fontSize:'14px'}}><input type="radio" name="freq" checked={formData.frequency === 'once'} onChange={() => setFormData({...formData, frequency: 'once'})} /> One time per user</label>
                      <label style={{display:'flex', alignItems:'center', gap:'8px', fontSize:'14px'}}><input type="radio" name="freq" checked={formData.frequency === 'always'} onChange={() => setFormData({...formData, frequency: 'always'})} /> Always</label>
                    </div>
                  </div>
                  <div style={{marginBottom:'24px'}}>
                    <StyledSelect label="URL Match Type" value={formData.url_rule_type} onChange={e => setFormData({...formData, url_rule_type: e.target.value})}>
                      <option value="contains">Contains</option><option value="exact">Exact Match</option><option value="starts_with">Starts With</option><option value="ends_with">Ends With</option>
                    </StyledSelect>
                    <StyledInput label="URL Value" placeholder="e.g. /pricing" value={formData.url_rule_value} onChange={e => setFormData({...formData, url_rule_value: e.target.value})} />
                  </div>
                  <div style={{padding:'20px', background:'#f9fafb', borderRadius:'8px', border:'1px solid #e5e7eb'}}>
                    <h4 style={{margin:'0 0 8px 0', fontSize:'14px'}}>User Type Targeting</h4>
                    <p style={{fontSize:'13px', color:'#6b7280', margin:0}}>Filter by Free/Pro/Enterprise users. (Coming Soon)</p>
                  </div>
                </div>
              )}

              {/* ACTION BUTTONS */}
              <div style={{marginTop:'auto', paddingTop:'24px'}}>
                {formData.status === 'active' ? (
                  <button
                    onClick={handleUpdate}
                    disabled={isPublishing || !initialFormData || (JSON.stringify(formData) === JSON.stringify(initialFormData) && JSON.stringify(steps) === JSON.stringify(initialSteps))}
                    style={{
                      width:'100%',
                      padding:'14px',
                      background: (isPublishing || !initialFormData || (JSON.stringify(formData) === JSON.stringify(initialFormData) && JSON.stringify(steps) === JSON.stringify(initialSteps))) ? '#9ca3af' : '#111827',
                      color:'white',
                      border:'none',
                      borderRadius:'8px',
                      fontWeight:600,
                      cursor: (isPublishing || !initialFormData || (JSON.stringify(formData) === JSON.stringify(initialFormData) && JSON.stringify(steps) === JSON.stringify(initialSteps))) ? 'not-allowed' : 'pointer',
                      fontSize:'14px',
                      opacity: isPublishing ? 0.7 : 1
                    }}
                  >
                    {isPublishing ? 'Publishing...' : 'Publish changes'}
                  </button>
                ) : (
                  <button
                    onClick={handlePublishToggle}
                    disabled={isPublishing}
                    style={{
                      width:'100%',
                      padding:'14px',
                      background: isPublishing ? '#9ca3af' : '#111827',
                      color:'white',
                      border:'none',
                      borderRadius:'8px',
                      fontWeight:600,
                      cursor: isPublishing ? 'not-allowed' : 'pointer',
                      fontSize:'14px',
                      opacity: isPublishing ? 0.7 : 1
                    }}
                  >
                    {isPublishing ? 'Publishing...' : 'Publish'}
                  </button>
                )}
              </div>
            </div>

            {/* Right: Preview Panel */}
            <div style={{background:'#FAF7F4', position:'relative', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', overflow:'hidden'}}>
               <div style={{position:'absolute', top:'24px', zIndex:50, background:'white', padding:'4px', borderRadius:'8px', boxShadow:'0 4px 12px rgba(0,0,0,0.05)', display:'flex', gap:'4px'}}>
                <button onClick={() => setPreviewDevice('desktop')} style={{padding:'8px 16px', background: previewDevice === 'desktop' ? '#f1f5f9' : 'white', border:'none', borderRadius:'6px', cursor:'pointer', fontWeight:600, color: previewDevice === 'desktop' ? '#111827' : '#9ca3af', fontSize:'13px'}}>Desktop</button>
                <button onClick={() => setPreviewDevice('mobile')} style={{padding:'8px 16px', background: previewDevice === 'mobile' ? '#f1f5f9' : 'white', border:'none', borderRadius:'6px', cursor:'pointer', fontWeight:600, color: previewDevice === 'mobile' ? '#111827' : '#9ca3af', fontSize:'13px'}}>Mobile</button>
              </div>
              <div style={{width: previewDevice === 'mobile' ? '375px' : '100%', height: previewDevice === 'mobile' ? '667px' : '100%', background: previewDevice === 'mobile' ? 'white' : 'transparent', borderRadius: previewDevice === 'mobile' ? '40px' : '0', boxShadow: previewDevice === 'mobile' ? '0 25px 50px -12px rgba(0, 0, 0, 0.1)' : 'none', border: previewDevice === 'mobile' ? '8px solid #111827' : 'none', position: 'relative', overflow: 'hidden', transition: 'all 0.3s ease'}}>
                <SurveyPreview formData={formData} steps={steps} isMobile={previewDevice === 'mobile'} />
              </div>
            </div>
          </div>
        )}

        {/* === RESPONSES / RESULTS === */}
        {view === 'responses' && (
          <>
            <h1 style={{fontSize: '42px', fontWeight: '600', letterSpacing: '-0.02em', color: '#111827', margin: '0 0 60px 0', lineHeight: 1}}>Responses</h1>
            <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(280px, 1fr))', gap:'24px', paddingRight:'48px'}}>
              {surveys.map(s => (
                <div key={s.id} style={cardStyle} onClick={() => loadResults(s)}>
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                    <h3 style={{ margin: 0, fontSize: '18px', fontWeight: '600', color: '#111827' }}>{s.name}</h3>
                    <div style={{fontSize:'20px', color:'#d1d5db'}}>➔</div>
                  </div>
                  <div style={{fontSize:'14px', color:'#6b7280'}}>View analytics</div>
                </div>
              ))}
            </div>
          </>
        )}

        {view === 'results_detail' && selectedSurvey && (
          <div style={{maxWidth:'1000px'}}>
            <button onClick={() => setView('responses')} style={{background:'none', border:'none', fontSize:'14px', color:'#64748b', marginBottom:'24px', cursor:'pointer', padding:0, fontWeight:500}}>← Back</button>
            <h1 style={{fontSize: '42px', fontWeight: '600', letterSpacing: '-0.02em', color: '#111827', margin: '0 0 40px 0', lineHeight: 1}}>{selectedSurvey.name}</h1>

            {loadingResponses ? (
              <div style={{background:'white', border:'1px solid #e5e7eb', borderRadius:'12px', padding:'80px 40px', textAlign:'center'}}>
                <div style={{display:'inline-block', width:'40px', height:'40px', border:'4px solid #f3f4f6', borderTop:'4px solid #111827', borderRadius:'50%', animation:'spin 1s linear infinite'}}></div>
                <p style={{marginTop:'20px', color:'#64748b', fontSize:'15px'}}>Loading responses...</p>
                <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
              </div>
            ) : (
              <>
                {analytics && (
                  <div style={{background:'white', border:'1px solid #e5e7eb', borderRadius:'12px', padding:'40px', display:'flex', alignItems:'center', gap:'40px', marginBottom:'40px', boxShadow:'0 4px 20px rgba(0,0,0,0.02)'}}>
                    <div style={{ fontSize: '64px', fontWeight: '700', color: analytics.color, lineHeight:1, letterSpacing:'-2px' }}>{analytics.npsScore}</div>
                    <div><div style={{ fontSize: '20px', fontWeight: '600', color: analytics.color, marginBottom:'6px' }}>NPS Score ({analytics.label})</div><div style={{ color: '#64748b', fontSize:'15px' }}>Based on <strong>{analytics.count}</strong> responses • Average Rating: <strong>{analytics.avg}</strong></div></div>
                  </div>
                )}
                <div style={{background:'white', border:'1px solid #e5e7eb', borderRadius:'12px', overflow:'hidden'}}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                    <thead>
                      <tr style={{ background: '#f9fafb', textAlign: 'left', borderBottom:'1px solid #e5e7eb' }}>
                        <th style={{padding:'20px', color:'#64748b', fontWeight:600}}>User</th>
                        <th style={{padding:'20px', color:'#64748b', fontWeight:600}}>Response</th>
                        <th style={{padding:'20px', color:'#64748b', fontWeight:600}}>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {responses.map(r => {
                        const npsStep = steps.find(s => s.module_type === 'nps');
                        const npsValue = npsStep && r.answers ? r.answers[npsStep.id] : null;

                        return (
                          <tr key={r.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                            <td style={{padding:'20px', color:'#111827', fontWeight:'500'}}>{r.external_id}</td>
                            <td style={{padding:'20px', color:'#111827', fontWeight:'600', fontSize:'16px'}}>
                              {npsValue !== null ? npsValue : '-'}
                            </td>
                            <td style={{padding:'20px', color:'#64748b'}}>
                              {new Date(r.submitted_at).toLocaleString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: 'numeric',
                                minute: '2-digit',
                                hour12: true
                              })}
                            </td>
                          </tr>
                        );
                      })}
                      {responses.length === 0 && <tr><td colSpan="3" style={{ padding: '60px', textAlign: 'center', color: '#94a3b8' }}>No responses collected yet.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

      </main>
    </div>
  )
}

export default App
