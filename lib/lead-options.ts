export const leadStatuses = ["new", "assigned", "contacted", "in_discussion", "qualified", "converted", "closed", "spam"] as const;
export const leadPriorities = ["low", "normal", "high", "urgent"] as const;
export const enquiryCategories = ["product-selection", "technical-support", "project-specification", "dealer-distributor", "product-availability", "technical-document", "complaint", "general"] as const;
export const enquiryTeams = ["customer-care", "technical", "sales", "distribution", "quality"] as const;

export type LeadStatus = (typeof leadStatuses)[number];
export type LeadPriority = (typeof leadPriorities)[number];
export type EnquiryCategory = (typeof enquiryCategories)[number];
export type EnquiryTeam = (typeof enquiryTeams)[number];
