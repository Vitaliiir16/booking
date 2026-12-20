import { Link, useSearchParams } from 'react-router';
import { useCenters, useSections } from '../api/catalog';
import { Empty } from '../components/Empty';
import { FilterSelect } from '../components/FilterSelect';
import { Loaded } from '../components/Loaded';
import { SectionRow } from '../components/SectionRow';
import { AGE_CATEGORIES, LEVELS } from '../lib/format';
import { SPORTS } from '../lib/sports';
import { PageTitle } from '../components/PageTitle';

const FILTERS = ['sport', 'level', 'ageCategory', 'centerId'] as const;

export function SectionsPage() {
  const [params, setParams] = useSearchParams();
  const filters = {
    sport: params.get('sport') ?? undefined,
    level: params.get('level') ?? undefined,
    ageCategory: params.get('ageCategory') ?? undefined,
    centerId: params.get('centerId') ?? undefined,
  };
  const sections = useSections(filters);
  const centers = useCenters();
  const filtered = FILTERS.some((key) => filters[key]);

  function setFilter(key: (typeof FILTERS)[number], value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  return (
    <section>
      <PageTitle title="Sections" />
      <h1>Sections</h1>
      <form className="filters" aria-label="Filter sections" onSubmit={(e) => e.preventDefault()}>
        <FilterSelect label="Sport" value={filters.sport} options={SPORTS} onChange={(v) => setFilter('sport', v)} />
        <FilterSelect label="Level" value={filters.level} options={LEVELS} onChange={(v) => setFilter('level', v)} />
        <FilterSelect label="Age" value={filters.ageCategory} options={AGE_CATEGORIES} onChange={(v) => setFilter('ageCategory', v)} />
        <FilterSelect
          label="Centre"
          value={filters.centerId}
          options={(centers.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
          onChange={(v) => setFilter('centerId', v)}
        />
      </form>
      <Loaded query={sections}>
        {(list) =>
          list.length === 0 ? (
            <Empty>
              <p>No sections match these filters.</p>
              {filtered && (
                <p>
                  <Link to="/" replace>
                    Clear filters
                  </Link>
                </p>
              )}
            </Empty>
          ) : (
            <ul className="rows" aria-live="polite">
              {list.map((section) => (
                <SectionRow key={section.id} section={section} />
              ))}
            </ul>
          )
        }
      </Loaded>
    </section>
  );
}
