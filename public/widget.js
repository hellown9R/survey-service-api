(function () {
  console.log("--- Widget Loaded: V10 (MULTI-STEP) ---");

  window.SurveyService = {
    config: null,
    surveyData: null,
    currentStepIndex: 0,
    answers: {},
    visibleSteps: [],

    init(cfg) {
      this.config = {
        apiBase: cfg.apiBase || 'http://localhost:8080',
        userId: cfg.userId || 'anonymous_' + Date.now(),
        accountId: cfg.accountId
      };
      console.log("[Widget V10] Initialized with config:", this.config);
    },

    async checkAndShowSurvey() {
      if (!this.config || !this.config.accountId) {
        console.warn("[Widget V10] No accountId provided. Cannot fetch survey.");
        return;
      }

      const sessionKey = `survey_completed_${this.config.accountId}_${this.config.userId}`;
      if (sessionStorage.getItem(sessionKey)) {
        console.log("[Widget V10] User already completed survey this session.");
        return;
      }

      try {
        const response = await fetch(`${this.config.apiBase}/sdk/get-survey`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accountId: this.config.accountId,
            userId: this.config.userId,
            url: window.location.href,
            path: window.location.pathname
          })
        });

        if (!response.ok) {
          console.error("[Widget V10] Failed to fetch survey:", response.statusText);
          return;
        }

        const data = await response.json();
        console.log("[Widget V10] Survey data:", data);

        if (data.survey && data.survey.steps && data.survey.steps.length > 0) {
          this.surveyData = data.survey;
          this.visibleSteps = this.evaluateSkipLogic(data.survey.steps);
          this.currentStepIndex = 0;
          this.answers = {};
          this.renderSurvey();
        } else {
          console.log("[Widget V10] No active survey for this user.");
        }
      } catch (error) {
        console.error("[Widget V10] Error fetching survey:", error);
      }
    },

    evaluateSkipLogic(allSteps) {
      return allSteps.filter(step => {
        if (!step.skip_logic) return true;

        const { conditions, logic } = step.skip_logic;
        const results = conditions.map(condition => {
          const sourceAnswer = this.answers[condition.source_step_id];
          if (sourceAnswer === undefined) return false;

          let matches = false;
          switch (condition.operator) {
            case '<':
              matches = sourceAnswer < condition.value;
              break;
            case '<=':
              matches = sourceAnswer <= condition.value;
              break;
            case '=':
              matches = sourceAnswer == condition.value;
              break;
            case '>=':
              matches = sourceAnswer >= condition.value;
              break;
            case '>':
              matches = sourceAnswer > condition.value;
              break;
            case '!=':
              matches = sourceAnswer != condition.value;
              break;
            case 'contains':
              matches = String(sourceAnswer).includes(condition.value);
              break;
          }

          return condition.action === 'show' ? matches : !matches;
        });

        return logic === 'AND' ? results.every(r => r) : results.some(r => r);
      });
    },

    renderSurvey() {
      const step = this.visibleSteps[this.currentStepIndex];
      const position = this.surveyData.position || 'bottom_right';

      let modal = document.getElementById('survey-widget-modal');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'survey-widget-modal';
        document.body.appendChild(modal);
      }

      modal.style.cssText = `
        position: fixed;
        ${position === 'bottom_right' ? 'bottom: 20px; right: 20px;' : ''}
        ${position === 'bottom_left' ? 'bottom: 20px; left: 20px;' : ''}
        ${position === 'top_right' ? 'top: 20px; right: 20px;' : ''}
        ${position === 'top_left' ? 'top: 20px; left: 20px;' : ''}
        ${position === 'center' ? 'top: 50%; left: 50%; transform: translate(-50%, -50%);' : ''}
        width: 400px;
        max-width: 90vw;
        background: white;
        border-radius: 12px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.15);
        z-index: 999999;
        font-family: ${this.surveyData.font_body || 'Inter, sans-serif'};
      `;

      modal.innerHTML = '';

      // Header
      const header = document.createElement('div');
      header.style.cssText = `
        background: ${this.surveyData.primary_color || '#111827'};
        color: ${this.surveyData.secondary_color || '#ffffff'};
        padding: 16px 20px;
        border-radius: 12px 12px 0 0;
        font-family: ${this.surveyData.font_header || 'Inter, sans-serif'};
        font-weight: 600;
        font-size: 16px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      `;
      header.innerHTML = `
        <span>${this.surveyData.name || 'Survey'}</span>
        <button id="survey-close-btn" style="background:none;border:none;color:inherit;font-size:20px;cursor:pointer;padding:0;line-height:1;">&times;</button>
      `;
      modal.appendChild(header);

      // Body
      const body = document.createElement('div');
      body.style.cssText = 'padding: 24px 20px;';

      this.renderStep(step, body);
      modal.appendChild(body);

      // Footer (if not thank_you)
      if (step.module_type !== 'thank_you') {
        const footer = this.createFooter(step);
        modal.appendChild(footer);
      }

      // Close button handler
      document.getElementById('survey-close-btn').onclick = () => {
        modal.remove();
      };
    },

    renderStep(step, container) {
      const config = step.config || {};

      switch (step.module_type) {
        case 'nps':
          this.renderNPS(step, config, container);
          break;
        case 'text':
          this.renderText(step, config, container);
          break;
        case 'multiple_choice':
          this.renderMultipleChoice(step, config, container);
          break;
        case 'rating':
          this.renderRating(step, config, container);
          break;
        case 'thank_you':
          this.renderThankYou(step, config, container);
          break;
      }
    },

    renderNPS(step, config, container) {
      const question = document.createElement('div');
      question.textContent = config.question_text || 'How likely are you to recommend us?';
      question.style.cssText = 'margin-bottom: 16px; font-weight: 500; color: #1f2937;';
      container.appendChild(question);

      const grid = document.createElement('div');
      grid.style.cssText = 'display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; margin-bottom: 12px;';

      for (let i = 0; i <= 10; i++) {
        const btn = document.createElement('button');
        btn.textContent = i;
        btn.style.cssText = `
          width: 36px; height: 36px;
          border: 2px solid #d1d5db;
          background: white;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 600;
          font-size: 14px;
          color: #374151;
          transition: all 0.2s;
        `;
        btn.onmouseover = () => {
          btn.style.background = this.surveyData.primary_color || '#111827';
          btn.style.color = this.surveyData.secondary_color || '#ffffff';
          btn.style.borderColor = this.surveyData.primary_color || '#111827';
        };
        btn.onmouseout = () => {
          btn.style.background = 'white';
          btn.style.color = '#374151';
          btn.style.borderColor = '#d1d5db';
        };
        btn.onclick = () => {
          this.answers[step.id] = i;
          this.nextStep();
        };
        grid.appendChild(btn);
      }
      container.appendChild(grid);

      const labels = document.createElement('div');
      labels.style.cssText = 'display: flex; justify-content: space-between; font-size: 12px; color: #6b7280;';
      labels.innerHTML = `<span>${config.min_label || 'Not likely'}</span><span>${config.max_label || 'Very likely'}</span>`;
      container.appendChild(labels);
    },

    renderText(step, config, container) {
      const question = document.createElement('div');
      question.textContent = config.question_text || 'Your feedback';
      question.style.cssText = 'margin-bottom: 12px; font-weight: 500; color: #1f2937;';
      container.appendChild(question);

      const textarea = document.createElement('textarea');
      textarea.id = 'survey-text-input';
      textarea.placeholder = config.placeholder || 'Type here...';
      textarea.rows = config.rows || 4;
      textarea.style.cssText = `
        width: 100%;
        padding: 12px;
        border: 2px solid #d1d5db;
        border-radius: 8px;
        font-family: inherit;
        font-size: 14px;
        resize: vertical;
        box-sizing: border-box;
        outline: none;
      `;
      textarea.onfocus = () => {
        textarea.style.borderColor = this.surveyData.primary_color || '#111827';
      };
      textarea.onblur = () => {
        textarea.style.borderColor = '#d1d5db';
      };
      container.appendChild(textarea);
    },

    renderMultipleChoice(step, config, container) {
      const question = document.createElement('div');
      question.textContent = config.question_text || 'Choose an option';
      question.style.cssText = 'margin-bottom: 12px; font-weight: 500; color: #1f2937;';
      container.appendChild(question);

      const options = config.options || ['Option 1', 'Option 2'];
      options.forEach(option => {
        const btn = document.createElement('button');
        btn.textContent = option;
        btn.style.cssText = `
          width: 100%;
          padding: 12px;
          margin-bottom: 8px;
          border: 2px solid #d1d5db;
          background: white;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 500;
          font-size: 14px;
          color: #374151;
          text-align: left;
          transition: all 0.2s;
        `;
        btn.onmouseover = () => {
          btn.style.background = this.surveyData.primary_color || '#111827';
          btn.style.color = this.surveyData.secondary_color || '#ffffff';
          btn.style.borderColor = this.surveyData.primary_color || '#111827';
        };
        btn.onmouseout = () => {
          btn.style.background = 'white';
          btn.style.color = '#374151';
          btn.style.borderColor = '#d1d5db';
        };
        btn.onclick = () => {
          this.answers[step.id] = option;
          this.nextStep();
        };
        container.appendChild(btn);
      });
    },

    renderRating(step, config, container) {
      const question = document.createElement('div');
      question.textContent = config.question_text || 'Rate your experience';
      question.style.cssText = 'margin-bottom: 16px; font-weight: 500; color: #1f2937;';
      container.appendChild(question);

      const grid = document.createElement('div');
      grid.style.cssText = 'display: flex; gap: 12px; justify-content: center;';

      const emojis = config.emojis || ['😞', '😕', '😐', '🙂', '😄'];
      emojis.forEach((emoji, idx) => {
        const btn = document.createElement('button');
        btn.textContent = emoji;
        btn.style.cssText = `
          width: 60px; height: 60px;
          border: none;
          background: #f3f4f6;
          border-radius: 50%;
          font-size: 28px;
          cursor: pointer;
          transition: all 0.2s;
        `;
        btn.onmouseover = () => {
          btn.style.transform = 'scale(1.1)';
          btn.style.background = '#e5e7eb';
        };
        btn.onmouseout = () => {
          btn.style.transform = 'scale(1)';
          btn.style.background = '#f3f4f6';
        };
        btn.onclick = () => {
          this.answers[step.id] = idx + 1;
          this.nextStep();
        };
        grid.appendChild(btn);
      });
      container.appendChild(grid);
    },

    renderThankYou(step, config, container) {
      container.innerHTML = `
        <div style="text-align: center; padding: 20px 0;">
          <div style="font-size: 48px; margin-bottom: 16px;">🎉</div>
          <h3 style="margin: 0 0 8px 0; font-size: 20px; color: #1f2937;">${config.title || 'Thank you!'}</h3>
          <p style="margin: 0; font-size: 14px; color: #6b7280;">${config.message || 'We appreciate your feedback.'}</p>
        </div>
      `;
      this.submitSurvey();
    },

    createFooter(step) {
      const footer = document.createElement('div');
      footer.style.cssText = 'padding: 0 20px 20px 20px; display: flex; justify-content: space-between; align-items: center;';

      // Back button
      if (this.currentStepIndex > 0) {
        const backBtn = document.createElement('button');
        backBtn.textContent = 'Back';
        backBtn.style.cssText = `
          padding: 10px 20px;
          border: 1px solid #d1d5db;
          background: white;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          font-size: 14px;
          color: #374151;
          transition: all 0.2s;
        `;
        backBtn.onmouseover = () => {
          backBtn.style.background = '#f9fafb';
        };
        backBtn.onmouseout = () => {
          backBtn.style.background = 'white';
        };
        backBtn.onclick = () => this.previousStep();
        footer.appendChild(backBtn);
      } else {
        footer.appendChild(document.createElement('div'));
      }

      // Right side buttons
      const rightButtons = document.createElement('div');
      rightButtons.style.cssText = 'display: flex; gap: 8px;';

      // Skip button (for optional steps)
      if (!step.is_required) {
        const skipBtn = document.createElement('button');
        skipBtn.textContent = 'Skip';
        skipBtn.style.cssText = `
          padding: 10px 20px;
          border: 1px solid #d1d5db;
          background: white;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          font-size: 14px;
          color: #6b7280;
          transition: all 0.2s;
        `;
        skipBtn.onmouseover = () => {
          skipBtn.style.background = '#f9fafb';
        };
        skipBtn.onmouseout = () => {
          skipBtn.style.background = 'white';
        };
        skipBtn.onclick = () => this.nextStep();
        rightButtons.appendChild(skipBtn);
      }

      // Next button (for text module)
      if (step.module_type === 'text') {
        const nextBtn = document.createElement('button');
        nextBtn.textContent = 'Next';
        nextBtn.style.cssText = `
          padding: 10px 20px;
          background: ${this.surveyData.primary_color || '#111827'};
          color: ${this.surveyData.secondary_color || '#ffffff'};
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          font-size: 14px;
          transition: all 0.2s;
        `;
        nextBtn.onmouseover = () => {
          nextBtn.style.opacity = '0.9';
        };
        nextBtn.onmouseout = () => {
          nextBtn.style.opacity = '1';
        };
        nextBtn.onclick = () => {
          const textValue = document.getElementById('survey-text-input').value.trim();
          if (step.is_required && !textValue) {
            alert('This field is required');
            return;
          }
          if (textValue) {
            this.answers[step.id] = textValue;
          }
          this.nextStep();
        };
        rightButtons.appendChild(nextBtn);
      }

      footer.appendChild(rightButtons);
      return footer;
    },

    nextStep() {
      // Re-evaluate skip logic after each answer
      this.visibleSteps = this.evaluateSkipLogic(this.surveyData.steps);

      if (this.currentStepIndex < this.visibleSteps.length - 1) {
        this.currentStepIndex++;
        this.renderSurvey();
      } else {
        const lastStep = this.visibleSteps[this.visibleSteps.length - 1];
        if (lastStep.module_type !== 'thank_you') {
          this.submitSurvey();
        }
      }
    },

    previousStep() {
      if (this.currentStepIndex > 0) {
        this.currentStepIndex--;
        this.renderSurvey();
      }
    },

    async submitSurvey() {
      try {
        await fetch(`${this.config.apiBase}/sdk/responses`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: this.config.userId,
            surveyId: this.surveyData.id,
            answers: this.answers
          })
        });

        const sessionKey = `survey_completed_${this.config.accountId}_${this.config.userId}`;
        sessionStorage.setItem(sessionKey, 'true');

        // Show thank you if not already shown
        const lastStep = this.visibleSteps[this.visibleSteps.length - 1];
        if (lastStep.module_type !== 'thank_you') {
          const modal = document.getElementById('survey-widget-modal');
          if (modal) {
            modal.innerHTML = `
              <div style="padding: 40px; text-align: center; font-family: ${this.surveyData.font_body || 'Inter, sans-serif'};">
                <div style="font-size: 48px; margin-bottom: 16px;">🎉</div>
                <h3 style="margin: 0 0 8px 0; font-size: 20px; color: #1f2937;">Thank you!</h3>
                <p style="margin: 0; font-size: 14px; color: #6b7280;">We appreciate your feedback.</p>
              </div>
            `;
          }
        }

        setTimeout(() => {
          const modal = document.getElementById('survey-widget-modal');
          if (modal) {
            modal.remove();
          }
        }, 3000);
      } catch (error) {
        console.error('[Widget V10] Failed to submit survey:', error);
      }
    }
  };

  console.log("[Widget V10] SurveyService ready");
})();
