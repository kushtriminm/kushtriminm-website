// The agency's first year. The "48 years" on the About page counts from here and goes up by one every January 1st.
export const FOUNDED_YEAR = 1979;

export const yearsInBusiness = (now = new Date()) => now.getFullYear() - FOUNDED_YEAR;
