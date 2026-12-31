import { forwardRef } from 'react';
import { Icon } from '@iconify/react';
import search from '@iconify-icons/lucide/search';
import { TextInput } from '@/shared/components/forms/TextInput';

export const SearchField = forwardRef(function SearchField(props, ref) {
  return <TextInput {...props} ref={ref} endIcon={<Icon icon={search} />} />;
});
