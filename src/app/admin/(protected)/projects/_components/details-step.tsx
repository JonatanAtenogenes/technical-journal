'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { parseTags, type LocaleContent } from './form-values';

type DetailsStepProps = {
  en: LocaleContent;
  setEn: (value: LocaleContent) => void;
  es: LocaleContent;
  setEs: (value: LocaleContent) => void;
};

// Step 2: everything about the project's content except the MDX body itself.
export function DetailsStep({ en, setEn, es, setEs }: DetailsStepProps) {
  return (
    <Tabs defaultValue="en">
      <TabsList>
        <TabsTrigger value="en">English</TabsTrigger>
        <TabsTrigger value="es">Español</TabsTrigger>
      </TabsList>
      <TabsContent value="en">
        <LocaleDetailsFields value={en} onChange={setEn} />
      </TabsContent>
      <TabsContent value="es">
        <LocaleDetailsFields value={es} onChange={setEs} />
      </TabsContent>
    </Tabs>
  );
}

// Step 2: everything about the project's content except the MDX body itself.
function LocaleDetailsFields({
  value,
  onChange,
}: {
  value: LocaleContent;
  onChange: (v: LocaleContent) => void;
}) {
  // Raw text the user is typing. Rebuilding the input from the parsed
  // array on every keystroke drops a just-typed comma or space, so the
  // input keeps its own text and only the parsed array goes up to the form.
  const [partTagsInput, setPartTagsInput] = useState(
    value.part_tags.join(', '),
  );

  function handlePartTagsChange(raw: string) {
    setPartTagsInput(raw);
    onChange({ ...value, part_tags: parseTags(raw) });
  }

  return (
    <div className="grid gap-4 pt-4 sm:grid-cols-2">
      <div className="space-y-2">
        <Label>Title</Label>
        <Input
          value={value.title}
          onChange={(e) => onChange({ ...value, title: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label>Category</Label>
        <Input
          value={value.category}
          onChange={(e) => onChange({ ...value, category: e.target.value })}
          placeholder="Developer Tools"
        />
      </div>

      <div className="space-y-2 sm:col-span-2">
        <Label>Description</Label>
        <Textarea
          value={value.description}
          onChange={(e) => onChange({ ...value, description: e.target.value })}
          rows={3}
        />
      </div>

      <div className="space-y-2 sm:col-span-2">
        <Label>Part tags (comma-separated, display-only)</Label>
        <Input
          value={partTagsInput}
          onChange={(e) => handlePartTagsChange(e.target.value)}
          placeholder="next-intl, Expressive Code"
        />
      </div>
    </div>
  );
}
