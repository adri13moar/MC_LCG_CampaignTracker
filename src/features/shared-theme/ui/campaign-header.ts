export interface CampaignHeaderOptions {
  campaignName?: string;
  coverUrl?: string;
  fallbackName: string;
  headingTag?: 'h1' | 'p';
}

function createCoverPlaceholder(name: string): HTMLElement {
  const placeholder = document.createElement('span');
  placeholder.dataset.role = 'campaign-header-cover-placeholder';
  placeholder.dataset.field = 'cover-placeholder';
  placeholder.setAttribute('aria-hidden', 'true');
  placeholder.textContent = name;
  return placeholder;
}

export function createCampaignHeader(options: CampaignHeaderOptions): HTMLElement {
  const name = options.campaignName ?? options.fallbackName;
  const header = document.createElement('header');
  header.dataset.role = 'campaign-header';

  if (options.coverUrl === undefined) {
    header.append(createCoverPlaceholder(name));
  } else {
    const cover = document.createElement('img');
    cover.dataset.role = 'campaign-header-cover';
    cover.dataset.field = 'cover';
    cover.setAttribute('src', options.coverUrl);
    cover.setAttribute('alt', name);
    cover.addEventListener(
      'error',
      () => {
        cover.replaceWith(createCoverPlaceholder(name));
      },
      { once: true },
    );
    header.append(cover);
  }

  const heading = document.createElement(options.headingTag ?? 'h1');
  heading.dataset.role = 'campaign-header-name';
  heading.dataset.field = 'campaign-name';
  heading.textContent = name;
  header.append(heading);
  return header;
}
