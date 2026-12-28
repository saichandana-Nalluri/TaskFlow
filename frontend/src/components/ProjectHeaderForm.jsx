import React from 'react';

export default function ProjectHeaderForm({ project, onChange, onLoadPreset }) {
  const handleField = (field) => (event) => {
    onChange({ ...project, [field]: event.target.value });
  };

  return (
    <section className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">Project Details</h2>
          <p className="card-desc">Define the active emergency relief operation or load a preset scenario.</p>
        </div>
        <div className="inline-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onLoadPreset('integrationDemo')}
          >
            INTEGRATION.md (T1–T5)
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onLoadPreset('rescueStarter')}
          >
            Starter (T101–T104)
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onLoadPreset('floodRelief')}
          >
            Flood Relief (8 tasks)
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onLoadPreset('cyclicDemo')}
          >
            Cycle Demo
          </button>
        </div>
      </div>

      <div className="form-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        <div className="field">
          <label htmlFor="projectName">Project Name</label>
          <input
            id="projectName"
            type="text"
            value={project.projectName}
            onChange={handleField('projectName')}
            placeholder="e.g. RescueFlow"
          />
        </div>
        <div className="field">
          <label htmlFor="projectLocation">Location</label>
          <input
            id="projectLocation"
            type="text"
            value={project.location}
            onChange={handleField('location')}
            placeholder="e.g. Coastal Relief Zone A"
          />
        </div>
        <div className="field">
          <label htmlFor="projectStartDate">Start Date</label>
          <input
            id="projectStartDate"
            type="date"
            value={project.projectStartDate}
            onChange={handleField('projectStartDate')}
          />
        </div>
        <div className="field">
          <label htmlFor="projectDescription">Description</label>
          <input
            id="projectDescription"
            type="text"
            value={project.description}
            onChange={handleField('description')}
            placeholder="Emergency relief task coordination"
          />
        </div>
      </div>
    </section>
  );
}
