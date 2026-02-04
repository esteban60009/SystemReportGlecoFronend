import React from "react";

function ProgressSteps({ currentStep, steps, isMobile }) {
  const getStepStatus = (stepIndex) => {
    const currentIndex = steps.findIndex(step => step.key === currentStep);
    if (stepIndex < currentIndex) return "completed";
    if (stepIndex === currentIndex) return "current";
    return "pending";
  };

  return (
    <div className="progress-steps">
      <div className="progress-line"></div>
      {steps.map((step, index) => {
        const status = getStepStatus(index);
        return (
          <div key={step.key} className="step-container">
            <div className={`step-circle ${status}`}>
              {status === "completed" ? "✓" : step.number}
            </div>
            <div className="step-label">{step.label}</div>
          </div>
        );
      })}
    </div>
  );
}

export default ProgressSteps;