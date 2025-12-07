import { createClient } from '@supabase/supabase-js';


// Initialize database client
const supabaseUrl = 'https://apidpctttbnygrksdvcf.databasepad.com';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6IjAzYmExNmQ2LTlmMzUtNGQwMS1iYTY4LWUzNjU3YzM2MDlmNSJ9.eyJwcm9qZWN0SWQiOiJhcGlkcGN0dHRibnlncmtzZHZjZiIsInJvbGUiOiJhbm9uIiwiaWF0IjoxNzY0Mzg2MzE2LCJleHAiOjIwNzk3NDYzMTYsImlzcyI6ImZhbW91cy5kYXRhYmFzZXBhZCIsImF1ZCI6ImZhbW91cy5jbGllbnRzIn0.MnI7y0_Ud3XPrsXj543_PJD3FGTJ7GAUYM4mclADWsE';
const supabase = createClient(supabaseUrl, supabaseKey);


export { supabase };