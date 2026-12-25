'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useT } from '@/lib/i18n-client';
import { featuredProjects } from '../../../data/projects';
import ProjectMedia from '../../Projects/ProjectMedia';

const PROJECTS = featuredProjects();

/** Web work: a browser window with the live recording of one project and a dock to switch between them. */
const ProjectsShowcase = () => {
  const t = useT();
  const [active, setActive] = useState(0);
  const project = PROJECTS[active];

  return (
    <div className="show show-projects">
      <div className="glass show-window">
        <ProjectMedia key={project.id} project={project} />
        <div className="show-about">
          <div>
            <h2>{project.name}</h2>
            <p>{t(project.description)}</p>
          </div>
          <p className="show-links">
            <a href={project.demolink} target="_blank" rel="noreferrer">{t('btn_live_demo')} <span aria-hidden>↗</span></a>
            <a href={project.codelink} target="_blank" rel="noreferrer">{t('btn_code')} <span aria-hidden>↗</span></a>
          </p>
        </div>
      </div>

      <div role="group" aria-label={t('show_projects_label')} className="glass show-dock">
        {PROJECTS.map((item, i) => (
          <button key={item.id} type="button" aria-pressed={i === active} aria-label={item.name} onClick={() => setActive(i)}>
            <Image src={item.poster} alt="" fill sizes="180px" className="object-cover" />
          </button>
        ))}
      </div>
    </div>
  );
};

export default ProjectsShowcase;
