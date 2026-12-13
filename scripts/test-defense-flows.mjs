import { expect as playwrightExpect } from '@playwright/test';

const expect = playwrightExpect.configure({ timeout: 20_000 });

export async function verifyDefenseFlows(browser, url) {
  const contexts = [];
  async function signIn(role) {
    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    await page.goto(url + '/login');
    await page
      .getByRole('group', { name: 'Local demo accounts' })
      .getByRole('button', { name: role, exact: true })
      .click();
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await expect(page).toHaveURL(url + '/dashboard');
    return page;
  }
  try {
    const student = await signIn('student');
    const alumni = await signIn('alumni');
    const admin = await signIn('admin');
    await admin.goto(url + '/moderation');
    await admin.getByText('Review affiliation', { exact: true }).click();
    await admin.getByLabel('Decision', { exact: true }).selectOption('APPROVED');
    await admin
      .getByLabel('Review reason')
      .fill('Approved fictional affiliation during the local defense rehearsal.');
    await admin.getByRole('button', { name: 'Record decision' }).click();
    await expect(admin.getByText('No pending affiliation requests on this page.')).toBeVisible();

    await student.goto(url + '/profile');
    await student
      .getByLabel('Headline', { exact: true })
      .fill('Software engineering student seeking campus collaborators');
    await student.getByRole('button', { name: 'Save profile', exact: true }).click();
    await expect(student.getByText('Profile saved.', { exact: true })).toBeVisible();
    await student.reload();
    await expect(student.getByLabel('Headline', { exact: true })).toHaveValue(
      'Software engineering student seeking campus collaborators',
    );

    await student.goto(url + '/posts');
    await student
      .getByLabel('Post text', { exact: true })
      .fill('A campus hackathon team is looking for a software engineer.');
    await student.getByRole('button', { name: 'Post', exact: true }).click();
    await expect(student.getByRole('status')).toContainText('Your post is live.');
    await student.getByRole('link', { name: 'View post', exact: true }).click();
    await expect(student).toHaveURL(/\/posts\/[a-f0-9-]{36}$/);
    const postUrl = student.url();
    await alumni.goto(postUrl);
    await alumni.getByRole('button', { name: 'Like', exact: true }).click();
    await expect(alumni.getByRole('button', { name: 'Liked', exact: true })).toBeVisible();
    await alumni
      .getByLabel('Write a comment', { exact: true })
      .fill('Interested! I can help with backend APIs.');
    await alumni.getByRole('button', { name: 'Post comment', exact: true }).click();
    await expect(
      alumni
        .getByText('Interested! I can help with backend APIs.', { exact: true })
        .and(alumni.locator('p')),
    ).toBeVisible();
    await student.reload();
    await expect(
      student.getByText('Interested! I can help with backend APIs.', { exact: true }),
    ).toBeVisible();
    await student.getByRole('link', { name: 'Edit', exact: true }).click();
    await student
      .getByLabel('Post text', { exact: true })
      .fill('A campus hackathon team is looking for frontend and backend engineers.');
    await student.getByRole('button', { name: 'Save changes', exact: true }).click();
    await expect(
      student
        .getByText('A campus hackathon team is looking for frontend and backend engineers.', {
          exact: true,
        })
        .and(student.locator('p')),
    ).toBeVisible();
    await student.getByRole('button', { name: 'Delete post', exact: true }).click();
    await student.getByRole('button', { name: 'Confirm delete', exact: true }).click();
    await expect(student).toHaveURL(url + '/dashboard');
    console.log('Social posts verified: publish, react, comment, edit and delete.');

    await student.goto(url + '/messages?q=Demo+Alumni');
    await student.getByRole('button', { name: 'Send a message', exact: true }).click();
    await expect(student).toHaveURL(/\/conversations\/[a-f0-9-]{36}$/);
    const directThreadUrl = student.url();
    await student
      .getByLabel('Your message')
      .fill('Can you help with our project before we connect?');
    await student.getByRole('button', { name: 'Send message', exact: true }).click();
    await expect(
      student
        .getByRole('log')
        .locator('p')
        .filter({ hasText: 'Can you help with our project before we connect?' }),
    ).toBeVisible();
    await alumni.goto(directThreadUrl);
    await expect(alumni.getByRole('log')).toContainText(
      'Can you help with our project before we connect?',
    );
    await alumni.getByRole('button', { name: 'Reply', exact: true }).click();
    await alumni.getByLabel('Your message').fill('Yes, I can help with the business plan.');
    await alumni.getByRole('button', { name: 'Send message', exact: true }).click();
    await expect(
      alumni
        .getByRole('log')
        .locator('p')
        .filter({ hasText: 'Yes, I can help with the business plan.' }),
    ).toBeVisible();
    await expect(alumni.getByRole('log').locator('blockquote')).toContainText(
      'Can you help with our project before we connect?',
    );
    await student.reload();
    await expect(student.getByRole('log')).toContainText('Yes, I can help with the business plan.');
    console.log('Direct messages verified without a connection: open, send, read and reply.');

    await student.goto(url + '/projects/new');
    await student
      .getByLabel('Project title', { exact: true })
      .fill('Defense: campus resource exchange');
    await student
      .getByLabel('Project description', { exact: true })
      .fill(
        'A demonstration collaboration project for exchanging study resources between DIU departments.',
      );
    await student.getByLabel('Role title', { exact: true }).fill('Frontend collaborator');
    await student.getByRole('button', { name: 'Publish project', exact: true }).click();
    await expect(student).toHaveURL(/\/projects\/[a-f0-9-]{36}$/);
    await expect(
      student.getByRole('heading', { name: 'Defense: campus resource exchange', exact: true }),
    ).toBeVisible();

    await alumni.goto(url + '/opportunities/new');
    await alumni
      .getByLabel('Opportunity title', { exact: true })
      .fill('Defense: portfolio review workshop');
    await alumni
      .getByLabel('Description', { exact: true })
      .fill(
        'An example alumni-led portfolio review workshop for students preparing for their first internship.',
      );
    await alumni
      .getByLabel('Eligibility', { exact: true })
      .fill('DIU students building their first software engineering portfolio.');
    await alumni.getByRole('button', { name: 'Publish opportunity', exact: true }).click();
    await expect(alumni).toHaveURL(/\/opportunities\/[a-f0-9-]{36}$/);
    await expect(
      alumni.getByRole('heading', { name: 'Defense: portfolio review workshop', exact: true }),
    ).toBeVisible();

    await student.goto(url + '/members?q=Demo+Alumni');
    await student.getByRole('link', { name: 'Demo Alumni', exact: true }).click();
    await student.getByRole('button', { name: 'Request connection' }).click();
    await expect(student.getByText('Connection request sent.')).toBeVisible();
    await alumni.goto(url + '/connections');
    await alumni.getByRole('button', { name: 'Accept', exact: true }).click();
    await expect(alumni.getByText('Connected', { exact: true })).toBeVisible();
    await alumni.getByRole('link', { name: 'Message', exact: true }).click();
    await alumni.getByLabel('Your message').fill('Let us plan our DIU collaboration together.');
    await alumni.getByRole('button', { name: 'Send message', exact: true }).click();
    await expect(alumni.getByRole('log')).toContainText(
      'Let us plan our DIU collaboration together.',
    );
    await student.goto(url + '/connections');
    await student.getByRole('link', { name: 'Message', exact: true }).click();
    await expect(student.getByRole('log')).toContainText(
      'Let us plan our DIU collaboration together.',
    );

    await alumni.goto(url + '/projects');
    await alumni
      .getByRole('link', { name: 'Demo: build a campus collaboration app', exact: true })
      .click();
    await alumni.getByText('Apply for this role', { exact: true }).click();
    await alumni
      .getByLabel('Introduce yourself')
      .fill('I can contribute business planning and validate the campus collaboration idea.');
    await alumni.getByRole('button', { name: 'Submit application' }).click();
    await expect(alumni.getByText('Application submitted.')).toBeVisible();
    await student.goto(url + '/applications');
    await student.getByRole('button', { name: 'Accept application' }).click();
    await expect(student.getByText('accepted', { exact: true })).toBeVisible();
    await alumni.goto(url + '/applications');
    await expect(alumni.getByText('accepted', { exact: true })).toBeVisible();

    await student.goto(url + '/opportunities');
    await student
      .getByRole('link', { name: 'Demo: frontend internship and mentorship', exact: true })
      .click();
    await student.getByRole('button', { name: 'Save opportunity', exact: true }).click();
    await expect(student.getByRole('button', { name: 'Remove from saved' })).toBeVisible();
    await student.getByText('Report opportunity', { exact: true }).click();
    await student
      .getByLabel('Reason for report')
      .fill('Defense rehearsal: verify the content moderation workflow.');
    await student.getByRole('button', { name: 'Submit report' }).click();
    await expect(student.getByText('Report submitted for moderation.')).toBeVisible();
    await admin.goto(url + '/moderation?view=reports');
    await admin.getByText('Review report', { exact: true }).click();
    await admin.getByLabel('Decision', { exact: true }).selectOption('NO_ACTION');
    await admin
      .getByLabel('Moderation notes')
      .fill('Reviewed during the defense rehearsal; no policy violation.');
    await admin.getByRole('button', { name: 'Record decision' }).click();
    await expect(admin.getByText('No open reports on this page.')).toBeVisible();
    console.log(
      'Defense workflows verified: connections, messaging, application acceptance, saved opportunities and moderation.',
    );
  } finally {
    await Promise.all(contexts.map((context) => context.close()));
  }
}
