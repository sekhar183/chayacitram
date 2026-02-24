'use client';

import Link from 'next/link';
import Image from 'next/image';
import { PersonWithCount } from '@/types';

interface PersonCardProps {
  person: PersonWithCount;
  index: number;
}

export default function PersonCard({ person, index }: PersonCardProps) {
  return (
    <Link href={`/persons/${person.id}`} className="group block text-center">
      <div className="relative w-24 h-24 mx-auto rounded-full overflow-hidden bg-gray-800 ring-2 ring-transparent group-hover:ring-indigo-500 transition-all">
        {person.coverFaceName ? (
          <Image
            src={`/api/uploads/${person.coverFaceName}`}
            alt={person.name ?? `Person ${index + 1}`}
            fill
            className="object-cover"
            unoptimized
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-600">
            <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
        )}
      </div>
      <p className="mt-2 text-sm font-medium text-gray-300 truncate">{person.name ?? `Person ${index + 1}`}</p>
      <p className="text-xs text-gray-600">{person.faceCount} photos</p>
    </Link>
  );
}
