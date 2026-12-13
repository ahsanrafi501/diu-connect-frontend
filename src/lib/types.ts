export interface NamedItem {
  id: string;
  name: string;
}
export interface Department extends NamedItem {
  code: string;
}
export interface Account {
  id: string;
  email: string;
  status: string;
  emailVerifiedAt: string | null;
  accessRoles: { role: { code: 'MODERATOR' | 'ADMIN' } }[];
}
export interface SessionDTO {
  account: Account;
  csrfToken: string;
}
export type Session = SessionDTO;
export interface Catalog {
  departments: Department[];
  skills: NamedItem[];
  interests: NamedItem[];
}
export interface VerificationRequest {
  id: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVOKED';
  evidenceRef: string | null;
  reviewReason: string | null;
  reviewedAt: string | null;
  revokedAt: string | null;
  submittedAt: string;
}
export interface Affiliation {
  id: string;
  accountId: string;
  departmentId: string;
  kind: 'STUDENT' | 'ALUMNUS' | 'FACULTY';
  institutionalIdentifier: string | null;
  startYear: number;
  endYear: number | null;
  department: Department;
  verificationRequests: VerificationRequest[];
}
export interface AffiliationSummary {
  id: string;
  kind: 'STUDENT' | 'ALUMNUS' | 'FACULTY';
  startYear: number;
  endYear: number | null;
  department: { code: string; name: string };
  verificationRequests: { id: string }[];
}
export interface Profile {
  accountId: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  avatarUrl: string | null;
  availabilityHours: string | number | null;
  portfolioUrl: string | null;
  visibility: 'MEMBERS' | 'CONNECTIONS' | 'PRIVATE';
  version: number;
  updatedAt: string;
  skills: { skill: NamedItem }[];
  interests: { interest: NamedItem }[];
  account: { affiliations: AffiliationSummary[] };
}
export interface ProjectRole {
  id: string;
  projectId: string;
  title: string;
  capacity: number;
  expectedHours: string | number;
  skills: { skill: NamedItem; isRequired: boolean }[];
  _count: { applications: number };
}
export interface Project {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  stage: string;
  status: string;
  compensationKind: string;
  createdAt: string;
  expiresAt: string | null;
  roles: ProjectRole[];
  owner: { id: string; profile: { displayName: string; avatarUrl?: string | null } | null };
}
export interface Application {
  id: string;
  projectRoleId: string;
  applicantId: string;
  introduction: string;
  status: string;
  appliedAt: string;
  decidedAt: string | null;
  role: {
    id: string;
    projectId: string;
    title: string;
    capacity: number;
    expectedHours: string | number;
    project: { id: string; title: string; ownerId: string };
  };
  applicant: { id: string; profile: { displayName: string; avatarUrl?: string | null } | null };
}
export interface Opportunity {
  id: string;
  authorId: string;
  title: string;
  description: string;
  type: string;
  eligibility: string;
  deadline: string | null;
  applicationUrl: string | null;
  status: string;
  locationMode: string;
  createdAt: string;
  skills: { skill: NamedItem }[];
  author: { id: string; profile: { displayName: string; avatarUrl?: string | null } | null };
}
export interface SavedOpportunity {
  savedAt: string;
  opportunity: Opportunity;
}
export interface Connection {
  id: string;
  requesterId: string;
  recipientId: string;
  status: string;
  createdAt: string;
  respondedAt: string | null;
  conversation: { id: string } | null;
  requester: { id: string; profile: { displayName: string; avatarUrl?: string | null } | null };
  recipient: { id: string; profile: { displayName: string; avatarUrl?: string | null } | null };
}
export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
  replyToMessageId?: string | null;
  replyTo?: { id: string; senderId: string; body: string } | null;
}

export interface MessageRecipient {
  accountId: string;
  displayName: string;
  headline: string | null;
  avatarUrl?: string | null;
}
export interface DirectConversation {
  id: string;
  updatedAt: string;
  recipient: { id: string; profile: { displayName: string; avatarUrl?: string | null } | null };
  messages?: Message[];
}

export interface SocialPost {
  id: string;
  authorId: string;
  body: string;
  visibility: 'MEMBERS' | 'CONNECTIONS' | 'PRIVATE';
  imageUrl: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  editedAt: string | null;
  author: { id: string; profile: { displayName: string; avatarUrl: string | null } | null };
  _count: { likes: number; comments: number };
  likes: { accountId: string }[];
}
export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  body: string;
  version: number;
  createdAt: string;
  editedAt: string | null;
  author: SocialPost['author'];
}
export interface McpLink {
  id: string;
  linkedAt: string;
  revokedAt: string | null;
}
export interface VerificationQueueItem extends VerificationRequest {
  affiliation: Omit<Affiliation, 'verificationRequests'> & {
    account: {
      id: string;
      email: string;
      profile: { displayName: string; avatarUrl?: string | null } | null;
    };
  };
}
export interface Report {
  id: string;
  reporterId: string;
  targetAccountId: string | null;
  targetProjectId: string | null;
  targetOpportunityId: string | null;
  targetMessageId: string | null;
  targetPostId: string | null;
  targetCommentId: string | null;
  targetPost?: { id: string; body: string; authorId: string; removedAt: string | null } | null;
  targetComment?: {
    id: string;
    body: string;
    authorId: string;
    postId: string;
    removedAt: string | null;
  } | null;
  reason: string;
  status: string;
  createdAt: string;
  targetAccount?: {
    id: string;
    status: string;
    profile: { displayName: string; avatarUrl?: string | null } | null;
  } | null;
  targetProject?: Pick<Project, 'id' | 'title' | 'description' | 'ownerId' | 'status'> | null;
  targetOpportunity?: Pick<
    Opportunity,
    'id' | 'title' | 'description' | 'authorId' | 'status'
  > | null;
  targetMessage?: (Message & { removedAt: string | null }) | null;
  actions: { id: string; type: string; notes: string }[];
}
export interface ApiEnvelope<T> {
  data: T;
}
