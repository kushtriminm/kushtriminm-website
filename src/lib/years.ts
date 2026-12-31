// The business with the name Kushtrimi NM was founded in this year.
export const FOUNDED_YEAR = 1993;

// The transport tradition behind it (Neki Musa, archive video from 1979).
// The "47 years" on the About page counts from here and goes up by one every January 1st.
export const TRADITION_YEAR = 1979;

export const yearsInBusiness = (now = new Date()) => now.getFullYear() - TRADITION_YEAR;
