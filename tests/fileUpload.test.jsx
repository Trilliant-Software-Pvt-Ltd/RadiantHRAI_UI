import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FileUpload } from '@/shared/components/forms/FileUpload';
import { gstCompanyProfileSchema } from '@/admin/validations/core-settings/schemas';

function UploadExample() {
  const [file, setFile] = useState(null);
  return (
    <FileUpload
      label="Document"
      value={file}
      onChange={setFile}
      accept="image/png"
      uploadHint="PNG only"
      description="Choose a document."
    />
  );
}

describe('FileUpload', () => {
  const createObjectURL = vi.fn(() => 'blob:preview');
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    const NativeURL = globalThis.URL;
    vi.stubGlobal(
      'URL',
      class extends NativeURL {
        static createObjectURL = createObjectURL;
        static revokeObjectURL = revokeObjectURL;
      },
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('previews the selected image, replaces it, and removes it', async () => {
    const user = userEvent.setup();
    render(<UploadExample />);
    expect(screen.getByText('PNG only')).toBeVisible();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Upload a file for Document' })).toHaveFocus();
    expect(
      screen.getByRole('button', { name: 'Upload a file for Document' }),
    ).toHaveAccessibleDescription('PNG only Choose a document.');
    const input = screen.getByLabelText('Upload Document');
    const first = new File(['first'], 'first.png', { type: 'image/png' });
    await user.upload(input, first);
    expect(screen.getByText('first.png')).toBeVisible();
    const image = document.querySelector('.file-upload__preview img');
    Object.defineProperties(image, {
      naturalWidth: { value: 512 },
      naturalHeight: { value: 512 },
    });
    fireEvent.load(image);
    expect(screen.getByText(/512 × 512 px · 5 B/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Replace Document' })).toBeVisible();
    await user.upload(input, new File(['second'], 'second.png', { type: 'image/png' }));
    expect(screen.getByText('second.png')).toBeVisible();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:preview');
    await user.click(screen.getByRole('button', { name: 'Remove Document' }));
    expect(screen.getByText('PNG only')).toBeVisible();
    expect(screen.queryByText('second.png')).not.toBeInTheDocument();
    expect(revokeObjectURL).toHaveBeenCalledTimes(2);
  });

  it('accepts a dropped file and reports a multiple-file drop', () => {
    render(<UploadExample />);
    const zone = screen.getByRole('group', { name: 'Document file drop area' });
    const file = new File(['file'], 'dropped.png', { type: 'image/png' });
    fireEvent.drop(zone, { dataTransfer: { files: [file, file] } });
    expect(screen.getByRole('alert')).toHaveTextContent('Drop one file at a time.');
    fireEvent.drop(zone, { dataTransfer: { files: [file] } });
    expect(screen.getByText('dropped.png')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('reports an unavailable image preview', async () => {
    const user = userEvent.setup();
    render(<UploadExample />);
    await user.upload(
      screen.getByLabelText('Upload Document'),
      new File(['not an image'], 'broken.png', { type: 'image/png' }),
    );
    fireEvent.error(document.querySelector('.file-upload__preview img'));
    expect(screen.getByText(/Preview unavailable/)).toBeVisible();
  });

  it('reports a saved image that cannot be displayed while allowing replacement', () => {
    render(
      <FileUpload
        label="Document"
        value={null}
        onChange={vi.fn()}
        existingPreview={{ src: 'data:image/png;base64,invalid' }}
      />,
    );
    fireEvent.error(screen.getByRole('img', { name: 'Saved Document' }));
    expect(screen.getByText('Preview unavailable. You can upload a replacement.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Replace Document' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Remove Document' })).not.toBeInTheDocument();
  });

  it('validates the GST profile logo dimensions and stamp type and size', async () => {
    let width = 200;
    let height = 200;
    vi.stubGlobal(
      'Image',
      class {
        get naturalWidth() {
          return width;
        }
        get naturalHeight() {
          return height;
        }
        set src(value) {
          if (value) queueMicrotask(() => this.onload());
        }
      },
    );
    const schema = gstCompanyProfileSchema.pick({ logo: true, stamp: true });
    const logo = new File(['logo'], 'logo.png', { type: 'image/png' });
    const stamp = new File([new Uint8Array(1024 * 1024)], 'stamp.png', { type: 'image/png' });
    expect((await schema.safeParseAsync({ logo, stamp })).success).toBe(true);

    width = 199;
    height = 199;
    expect((await schema.safeParseAsync({ logo, stamp })).success).toBe(false);
    width = 300;
    height = 200;
    expect((await schema.safeParseAsync({ logo, stamp })).success).toBe(false);
    width = 200;
    height = 200;
    const largeStamp = new File([new Uint8Array(1024 * 1024 + 1)], 'large.png', {
      type: 'image/png',
    });
    expect((await schema.safeParseAsync({ logo, stamp: largeStamp })).success).toBe(false);
    const jpegStamp = new File(['stamp'], 'stamp.jpg', { type: 'image/jpeg' });
    expect((await schema.safeParseAsync({ logo, stamp: jpegStamp })).success).toBe(false);
    expect(revokeObjectURL).toHaveBeenCalled();
  });
});
