# Survey Steps/Modules Architecture Plan

## Overview
Transform surveys from single-question entities to multi-step flows where each step is a reusable, configurable module.

## Architectural Inspiration Analysis

From the image provided, key patterns observed:
1. **Vertical step flow** - Steps are arranged vertically showing clear progression
2. **Drag-and-drop reordering** - Visual affordance for reorganizing steps
3. **Module picker/library** - Ability to add new modules from a palette
4. **Step configuration** - Each module has its own settings/properties
5. **Visual step indicators** - Clear numbering and visual hierarchy
6. **Collapsible/expandable steps** - Manage complexity by expanding only what you're editing
7. **Delete/remove capability** - Easy removal of unwanted steps

---

## 1. Data Model Changes

### Current State
```
surveys table:
  - id, account_id, name, status, trigger_type, etc.

survey_questions table:
  - id, survey_id, type, question_text, options, position
```

### Proposed New Schema

#### Option A: Rename & Extend Existing Tables
```sql
-- Rename survey_questions to survey_steps (or keep questions but treat as steps)
ALTER TABLE survey_questions RENAME TO survey_steps;

-- Add new columns to survey_steps
ALTER TABLE survey_steps
  ADD COLUMN module_type VARCHAR(50) NOT NULL DEFAULT 'nps',
  ADD COLUMN step_order INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN config JSONB DEFAULT '{}',
  ADD COLUMN is_required BOOLEAN DEFAULT true,
  ADD COLUMN skip_logic JSONB DEFAULT NULL;

-- module_type values: 'nps', 'text', 'multiple_choice', 'rating', 'thank_you'
```

#### Option B: New Step-Centric Model (Cleaner)
```sql
-- Create new survey_steps table
CREATE TABLE survey_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  survey_id UUID NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL,
  module_type VARCHAR(50) NOT NULL, -- 'nps', 'text', 'multiple_choice', 'rating', 'thank_you'

  -- Module configuration (flexible JSON)
  config JSONB NOT NULL DEFAULT '{}',

  -- Common properties
  is_required BOOLEAN DEFAULT true,
  skip_logic JSONB DEFAULT NULL,

  created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(survey_id, step_order)
);

CREATE INDEX idx_survey_steps_survey_id ON survey_steps(survey_id);
CREATE INDEX idx_survey_steps_order ON survey_steps(survey_id, step_order);
```

**Recommendation**: Option B - Clean separation, easier to extend

---

## 2. Module Type Definitions

### Module Type: 'nps'
```json
{
  "module_type": "nps",
  "step_order": 1,
  "config": {
    "question_text": "How likely are you to recommend us?",
    "style": "colorful", // or "minimal"
    "min_label": "Not likely",
    "max_label": "Very likely"
  }
}
```

### Module Type: 'text'
```json
{
  "module_type": "text",
  "step_order": 2,
  "config": {
    "question_text": "What could we improve?",
    "placeholder": "Share your thoughts...",
    "max_length": 500,
    "rows": 4
  }
}
```

### Module Type: 'multiple_choice'
```json
{
  "module_type": "multiple_choice",
  "step_order": 3,
  "config": {
    "question_text": "Which feature interests you most?",
    "options": [
      "Dark Mode",
      "Mobile App",
      "API Access",
      "Advanced Analytics"
    ],
    "allow_multiple": false,
    "allow_other": true
  }
}
```

### Module Type: 'rating'
```json
{
  "module_type": "rating",
  "step_order": 4,
  "config": {
    "question_text": "How satisfied are you?",
    "emoji_set": "satisfaction", // or "stars", "hearts"
    "scale": 5,
    "labels": [
      "Very dissatisfied",
      "Dissatisfied",
      "Neutral",
      "Satisfied",
      "Very satisfied"
    ]
  }
}
```

### Module Type: 'thank_you'
```json
{
  "module_type": "thank_you",
  "step_order": 5,
  "config": {
    "title": "Thank you!",
    "message": "Your feedback helps us improve.",
    "icon": "checkmark", // or "celebration", "heart"
    "show_social_links": false,
    "cta_button": null // { "text": "Visit Website", "url": "https://..." }
  }
}
```

---

## 3. Response Data Model

### Current
```sql
survey_responses:
  - answers: { "question_id": "value" }
```

### Proposed
```sql
survey_responses:
  - answers: { "step_id": "value" }
  - step_completion: { "step_id": { "completed": true, "timestamp": "..." } }
  - current_step: INTEGER (for partial completions)
```

This allows tracking:
- Which step user is on
- Step-by-step completion rates
- Drop-off analysis per step

---

## 4. Frontend Component Architecture

### Component Hierarchy

```
SurveyEditor
├── StepsTab (new - replaces QuestionsTab)
│   ├── StepsList
│   │   ├── StepCard (draggable)
│   │   │   ├── StepHeader (type icon, question preview, drag handle)
│   │   │   ├── StepConfig (expandable)
│   │   │   │   ├── NPSModuleConfig
│   │   │   │   ├── TextModuleConfig
│   │   │   │   ├── MultipleChoiceModuleConfig
│   │   │   │   ├── RatingModuleConfig
│   │   │   │   └── ThankYouModuleConfig
│   │   │   └── StepActions (delete, duplicate)
│   │   └── AddStepButton
│   └── ModulePicker (modal/dropdown)
│       └── ModuleTypeCard × 5
├── DesignTab (existing - now applies to all steps)
├── TargetingTab (existing)
└── PreviewPane
    └── SurveyPreview (shows step-by-step flow)
```

### Key Components

#### `StepCard.jsx`
```jsx
const StepCard = ({ step, index, onUpdate, onDelete, onReorder }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="step-card" draggable>
      <StepHeader
        step={step}
        index={index}
        expanded={expanded}
        onToggle={() => setExpanded(!expanded)}
      />
      {expanded && (
        <StepConfigForm
          step={step}
          onChange={(updates) => onUpdate(step.id, updates)}
        />
      )}
      <StepActions
        onDelete={() => onDelete(step.id)}
        onDuplicate={() => onDuplicate(step)}
      />
    </div>
  );
};
```

#### `ModulePicker.jsx`
```jsx
const MODULE_TYPES = [
  { type: 'nps', label: 'NPS', icon: '📊', description: 'Net Promoter Score' },
  { type: 'text', label: 'Free Text', icon: '✍️', description: 'Open-ended question' },
  { type: 'multiple_choice', label: 'Multiple Choice', icon: '☑️', description: 'Select options' },
  { type: 'rating', label: 'Rating', icon: '⭐', description: 'Emoji scale' },
  { type: 'thank_you', label: 'Thank You', icon: '🎉', description: 'End screen' }
];

const ModulePicker = ({ onSelect, onClose }) => {
  return (
    <div className="module-picker-modal">
      <h3>Add Step</h3>
      <div className="module-grid">
        {MODULE_TYPES.map(module => (
          <ModuleCard
            key={module.type}
            {...module}
            onClick={() => {
              onSelect(module.type);
              onClose();
            }}
          />
        ))}
      </div>
    </div>
  );
};
```

---

## 5. API Changes

### Current Endpoints
```
GET    /api/surveys/:id              → includes questions
POST   /api/surveys                  → creates survey + questions
PUT    /api/surveys/:id              → updates survey + questions
```

### New Endpoints

```
GET    /api/surveys/:id/steps        → get all steps for survey
POST   /api/surveys/:id/steps        → add new step
PUT    /api/surveys/:id/steps/:stepId → update step config
DELETE /api/surveys/:id/steps/:stepId → remove step
POST   /api/surveys/:id/steps/reorder → update step_order for multiple steps
```

### Reorder Endpoint Example
```javascript
POST /api/surveys/:id/steps/reorder
{
  "steps": [
    { "id": "step-1", "step_order": 0 },
    { "id": "step-2", "step_order": 1 },
    { "id": "step-3", "step_order": 2 }
  ]
}
```

---

## 6. Default Survey Templates

When creating a new survey, provide smart defaults:

### NPS Survey Template
```javascript
[
  { module_type: 'nps', step_order: 0, config: { ... } },
  { module_type: 'text', step_order: 1, config: { ... } },
  { module_type: 'thank_you', step_order: 2, config: { ... } }
]
```

### Feedback Survey Template
```javascript
[
  { module_type: 'rating', step_order: 0, config: { ... } },
  { module_type: 'text', step_order: 1, config: { ... } },
  { module_type: 'thank_you', step_order: 2, config: { ... } }
]
```

---

## 7. Drag & Drop Implementation

Use `@dnd-kit` library (React DnD alternative, better for lists):

```bash
npm install @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

```jsx
import { DndContext, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';

const StepsList = ({ steps, onReorder }) => {
  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      const oldIndex = steps.findIndex(s => s.id === active.id);
      const newIndex = steps.findIndex(s => s.id === over.id);
      onReorder(arrayMove(steps, oldIndex, newIndex));
    }
  };

  return (
    <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={steps} strategy={verticalListSortingStrategy}>
        {steps.map((step, index) => (
          <SortableStepCard key={step.id} step={step} index={index} />
        ))}
      </SortableContext>
    </DndContext>
  );
};
```

---

## 8. Migration Strategy

### Phase 1: Data Migration
1. Create `survey_steps` table
2. Migrate existing `survey_questions` to `survey_steps`:
   ```sql
   INSERT INTO survey_steps (survey_id, module_type, step_order, config)
   SELECT
     survey_id,
     type as module_type,
     position as step_order,
     jsonb_build_object(
       'question_text', question_text,
       'options', options
     ) as config
   FROM survey_questions;
   ```
3. Add default "thank_you" step to all surveys
4. Drop old `survey_questions` table (after verification)

### Phase 2: Backend API
1. Create new `/steps` endpoints
2. Keep old endpoints for backward compatibility (read-only)
3. Update survey creation to use steps model

### Phase 3: Frontend
1. Build new `StepsTab` component
2. Add module-specific config forms
3. Implement drag-and-drop
4. Update preview to show multi-step flow
5. Replace old questions UI with steps UI

### Phase 4: Widget Update
1. Update `test.html` (embed widget) to handle multi-step surveys
2. Add step navigation (Next/Previous buttons)
3. Track step completion
4. Show progress indicator

---

## 9. UX Considerations

### Step Flow UI
- **Progress indicator**: "Step 1 of 3"
- **Navigation**: "Next" button, "Back" button (except on first step)
- **Skip logic**: Conditional steps based on previous answers
- **Save progress**: Allow users to return later

### Editor UI
- **Collapsed by default**: Only expand step being edited
- **Visual hierarchy**: Clear numbering, icons, and type labels
- **Inline editing**: Edit question text directly in the card
- **Module library**: Searchable/filterable module picker
- **Reordering**: Drag handle on left side of each card

### Validation
- At least 1 question step required (nps/text/multiple_choice/rating)
- Thank you step recommended but not required
- Prevent duplicate thank_you steps (or allow only as last step)
- Validate module-specific config (e.g., multiple_choice needs options)

---

## 10. Future Enhancements

### Conditional Logic
```json
{
  "skip_logic": {
    "condition": "if",
    "rule": {
      "step_id": "step-1",
      "operator": "equals",
      "value": 10
    },
    "action": "skip_to",
    "target_step": "step-4"
  }
}
```

### Step Templates
- Save custom step configurations as templates
- Share templates across surveys
- Community template library

### A/B Testing
- Test different step orders
- Test different question phrasings
- Track completion rates per variant

### Multi-language Support
- Translate each step independently
- Language-specific config overrides

---

## Summary

**Core Changes:**
1. New `survey_steps` table with `module_type` and `config` JSONB
2. Frontend shift from single question editor to multi-step builder
3. Drag-and-drop reordering with visual step cards
4. Module picker for adding new steps
5. Module-specific configuration forms
6. Step-aware widget with navigation

**Benefits:**
- More flexible survey creation
- Reusable module patterns
- Better user experience (progressive disclosure)
- Easier to extend with new module types
- Better analytics (per-step drop-off rates)

**Inspiration from Image:**
- Vertical step layout ✓
- Drag-and-drop reordering ✓
- Visual module types with icons ✓
- Expandable configuration ✓
- Add/remove steps easily ✓
