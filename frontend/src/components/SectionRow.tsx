import { Link } from 'react-router';
import type { Section } from '../api/catalog';
import { AGE_CATEGORIES, LEVELS, labelOf } from '../lib/format';
import { sportName } from '../lib/sports';

export function SectionRow({ section }: { section: Section }) {
  return (
    <li className="row">
      <div>
        <Link to={`/sections/${section.id}`}>
          <strong>{section.name}</strong>
        </Link>
        <div className="muted">
          {sportName(section.sport)} · {labelOf(LEVELS, section.level)} ·{' '}
          {labelOf(AGE_CATEGORIES, section.ageCategory)}
        </div>
      </div>
      <div className="row-end muted">
        <div>
          {section.hallName}, {section.centerName}
        </div>
        <div>{section.trainerName}</div>
      </div>
    </li>
  );
}
