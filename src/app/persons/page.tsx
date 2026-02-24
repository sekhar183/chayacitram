'use client';

import { useEffect, useState } from 'react';
import { PersonWithCount } from '@/types';
import PersonCard from '@/components/persons/PersonCard';
import EmptyState from '@/components/ui/EmptyState';
import Spinner from '@/components/ui/Spinner';

export default function PersonsPage() {
  const [persons, setPersons] = useState<PersonWithCount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/persons')
      .then((r) => r.json())
      .then((d: { persons: PersonWithCount[] }) => setPersons(d.persons))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
        <h1 className="text-xl font-bold text-white">Persons</h1>
        <p className="text-sm text-gray-500">Faces are grouped automatically</p>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        {loading ? (
          <div className="flex justify-center py-24"><Spinner size="lg" /></div>
        ) : persons.length === 0 ? (
          <EmptyState
            title="No persons detected yet"
            description="Upload photos with faces. They'll be automatically grouped here after processing."
          />
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-6">
            {persons.map((person, i) => (
              <PersonCard key={person.id} person={person} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
