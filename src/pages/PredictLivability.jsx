import React, { useState, useEffect } from 'react';
// 1. Import useNavigate for routing
import { useNavigate } from 'react-router-dom';
// 2. Import ALL necessary icons used in the new Navbar
import { CloudSun, FileText, BarChart2, Zap, AlertTriangle, Download } from 'lucide-react'; 
import IndiaWeatherDashboard from '../components/IndiaWeatherMap';
// Assuming your FastAPI backend is running on port 8000
const API_BASE_URL = 'http://127.0.0.1:8000/api'; 

// --- 0. NAVIGATION CONSTANTS (UPDATED ROUTES) ---
const NAV_LINKS = [
    { name: 'Predict Livability', route: '/', icon: BarChart2 }, 
    // The Weather Map route, matching the path used in App.jsx
    { name: 'Weather Map', route: '/', icon: CloudSun },
    { name: 'Forecasting Trends', route: '/forecast', icon: FileText },
];

// --- Define Comparison Colors ---
// Updated colors for a more harmonious look
const COMPARISON_COLORS = ['#0077b6', '#ffc300', '#da2c43']; // Dark Blue, Gold, Deep Red

// --- 1. ENHANCED STYLES (Modern Gradients, Shadows, and Spacing) ---
const styles = {
    // Global Styles
    pageWrapper: {
        minHeight: '100vh', // Changed to 100vh for full-page coverage
        // Full Page Background Image
        backgroundImage: 'url("https://i.pinimg.com/1200x/e5/7a/e9/e57ae95938be07c183c25c57c30041bb.jpg")',
        backgroundSize: 'cover',
        backgroundPosition: 'center center',
        backgroundAttachment: 'fixed', // Ensures image stays fixed when scrolling
        backgroundColor: '#333', // Fallback color
        padding: '50px 30px',
        fontFamily: 'Montserrat, sans-serif', // Changed font for modern feel
    },
    mainContentContainer: {
        maxWidth: '1400px', // Wider container
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'row', 
        gap: '40px', // Adjusted gap for cleaner side-by-side layout
        alignItems: 'flex-start',
    },
    // New style for the two main feature columns (Prediction and Comparison)
    featureColumn: {
        flex: '1 1 50%',
        minWidth: '450px', 
        display: 'flex',
        flexDirection: 'column',
        gap: '40px', // Gap between Control Card and Result Card
    },
    // Enhanced Control Section Card (Primary Prediction) - ADDED minHeight and flex for stable layout
    controlSection: {
        // New Gradient: Professional Blue/White (ensuring high opacity)
        background: 'linear-gradient(145deg, #ffffff 10%, #eef7ff 90%)', 
        padding: '40px', // Increased padding
        borderRadius: '25px', // Larger border radius
        // New Shadow: Stronger, more attractive 3D pop
        boxShadow: '0 15px 30px rgba(0, 50, 100, 0.15), 0 0 10px rgba(0, 123, 255, 0.05) inset', 
        transition: 'all 0.5s cubic-bezier(0.2, 0.8, 0.4, 1)',
        border: '1px solid #d4e3f8',
        minHeight: '400px', // Set min height for visual balance
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between', // Push select and button to top/bottom
    },
    // Comparison Control Section Card (Distinct Look)
    comparisonControlSection: {
        // New Gradient: Soft Purple/White for contrast (ensuring high opacity)
        background: 'linear-gradient(145deg, #ffffff 10%, #f7f0ff 90%)', 
        padding: '40px',
        borderRadius: '25px',
        // New Shadow: Distinct soft purple shadow
        boxShadow: '0 15px 30px rgba(94, 84, 142, 0.15), 0 0 10px rgba(159, 134, 218, 0.05) inset',
        border: '1px solid #e5d8ff',
        minHeight: '400px', // Set min height for visual balance
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
    },
    // Report Control Section Card (New Look)
    reportControlSection: {
        // New Gradient: Muted Teal/White (ensuring high opacity)
        background: 'linear-gradient(145deg, #ffffff 10%, #effff0 90%)', 
        padding: '40px',
        borderRadius: '25px',
        // New Shadow: Soft green shadow
        boxShadow: '0 15px 30px rgba(16, 185, 129, 0.15), 0 0 10px rgba(16, 185, 129, 0.05) inset',
        border: '1px solid #d4f8d4',
    },
    // Result Card (Primary Prediction)
    resultCard: {
        // New Gradient: Light Mint/White (ensuring high opacity)
        background: 'linear-gradient(135deg, #f7fff7 0%, #ffffff 100%)', 
        padding: '50px',
        borderRadius: '25px',
        borderLeft: '10px solid #10b981', // Darker, impactful green accent
        boxShadow: '0 20px 40px rgba(16, 185, 129, 0.35)', // Deeper shadow
        transition: 'transform 0.3s',
        minHeight: '400px', // Set min height for consistency
    },
    // Comparison Card (Comparison Results)
    comparisonCard: {
        // New Gradient: Light Sky Blue/White (ensuring high opacity)
        background: 'linear-gradient(135deg, #f0f8ff 0%, #ffffff 100%)', 
        padding: '50px',
        borderRadius: '25px',
        borderLeft: '10px solid #0077b6', // Comparison Blue accent
        boxShadow: '0 20px 40px rgba(0, 119, 182, 0.35)',
        transition: 'transform 0.3s',
    },
    scoreText: {
        fontSize: '5em', // Even Larger score text
        fontWeight: '900',
        color: '#10b981', // Impactful Teal Green
        textShadow: '3px 3px 6px rgba(0, 0, 0, 0.15)',
        marginLeft: '25px',
    },
    
    // --- Dark FOOTER STYLES (Enhanced) ---
    footer: {
        backgroundColor: '#2c3e50', // Darker navy/grey
        color: '#ecf0f1', // Lighter grey text
        textAlign: 'center',
        padding: '30px 0', // More padding
        fontSize: '1em',
        marginTop: 'auto', 
        borderTop: '6px solid #3498db', // Blue accent line
    },
    navContent: { // Used in Footer for centering
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        maxWidth: '1400px', 
        margin: '0 auto',
        padding: '0 30px',
    },
    // Custom style for select dropdowns
    customSelect: (color) => ({
        width: '100%', padding: '15px 20px', borderRadius: '15px', 
        border: `3px solid ${color || '#bdc3c7'}`, backgroundColor: '#ffffff', 
        fontSize: '1.1em', appearance: 'none', 
        boxShadow: '0 6px 12px rgba(0, 0, 0, 0.1)',
        transition: 'border-color 0.4s, box-shadow 0.4s',
        cursor: 'pointer',
    }),
};


// --- 2. NAVBAR Component (Routes Handled by NAV_LINKS) ---
const NavBar = ({ navigate, setError }) => {
    // Determine the current active link to highlight it in the Navbar
    const currentPath = window.location.pathname; // Use window.location.pathname to get the current route

    return (
        <nav className="bg-white shadow-xl text-gray-800 p-5 sticky top-0 z-10 border-b-6 border-blue-600"> {/* Updated accent */}
            <div className="max-w-7xl mx-auto flex items-center justify-between w-full"> 
                
                {/* LEFT: Title and Tagline Grouped */}
                <div className="flex flex-col items-start"> 
                    <h1 className="text-4xl font-extrabold tracking-tight text-blue-900 flex items-center gap-3"> 
                        <CloudSun className="w-9 h-9 text-blue-500 animate-pulse" /> LIVSCORE
                    </h1>
                    {/* Tagline below the h1 */}
                    <h2 className="text-md font-medium text-gray-500 tracking-widest uppercase mt-1">
                        “Precision in Every Location”
                    </h2>
                </div>

                {/* RIGHT: Navigation Links */}
                <div className='flex flex-wrap justify-end gap-5 text-lg font-semibold'>
                    {NAV_LINKS.map((link) => (
                        <a
                            key={link.name}
                            href='#'
                            className={`flex items-center gap-2 px-5 py-2 rounded-full transition duration-300 ease-in-out ${
                                // Use the route property for comparison
                                link.route === currentPath 
                                    ? 'bg-blue-600 text-white shadow-lg hover:bg-blue-700 transform scale-105'
                                    : 'text-gray-700 hover:text-blue-600 hover:bg-blue-50'
                            }`}
                            onClick={(e) => { 
                                e.preventDefault(); 
                                
                                // Routing Logic: Check if the route is defined and navigate
                                if (link.route && link.route !== '/report') {
                                    navigate(link.route); 
                                } else {
                                    // Fallback for non-implemented routes/features
                                    setError(`Feature not yet implemented: ${link.name}`); 
                                }
                            }}
                        >
                            <link.icon className="w-5 h-5" />
                            {link.name}
                        </a>
                    ))}
                </div>
            </div>
        </nav>
    );
};


// --- 3. FOOTER Component ---
const Footer = () => (
    <div style={styles.footer}>
        <div style={styles.navContent}> 
            <p>© {new Date().getFullYear()}  LIVSCORE Platform. All rights reserved.</p>
        </div>
    </div>
);


// --- 4. FEATURE BREAKDOWN CHART Component (Styling Enhanced) ---
const StyledBreakdownChart = ({ breakdownData }) => {
    const preparedData = breakdownData
        .map(d => ({
            ...d,
            feature: d.feature.replace('_', ' '),
            contribution: parseFloat(d.contribution.toFixed(2)) 
        }))
        .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
        .slice(0, 6);

    if (preparedData.length === 0) return <p style={{ color: '#95a5a6' }}>No feature breakdown available to display.</p>;

    const maxAbsContribution = Math.max(...preparedData.map(d => Math.abs(d.contribution)));

    return (
        <div style={{ marginTop: '50px', padding: '30px 0', borderTop: '3px solid #e0e7ee' }}>
            <h3 style={{ color: '#10b981', fontSize: '1.8em', marginBottom: '30px', fontWeight: '700' }}>
                📊 Top 6 Feature Impact Analysis
            </h3>
            
            <div style={{display: 'flex', flexDirection: 'column', gap: '20px', marginTop: '30px'}}>
                {preparedData.map((d, index) => {
                    const isPositive = d.contribution >= 0;
                    const barWidth = (Math.abs(d.contribution) / maxAbsContribution) * 95; // Max 95%
                    const barColor = isPositive ? '#10b981' : '#f87171'; // Teal Green/Red

                    return (
                        <div key={index} style={{display: 'grid', gridTemplateColumns: '140px 1fr 70px', alignItems: 'center', gap: '25px', fontSize: '1.1em'}}>
                            <span style={{ fontWeight: 'bold', color: '#34495e', textAlign: 'left', textTransform: 'capitalize' }}>
                                {d.feature}
                            </span>
                            
                            <div style={{ position: 'relative', backgroundColor: '#eef2f7', borderRadius: '10px', height: '20px' }}>
                                <div style={{ 
                                    height: '100%',
                                    borderRadius: '10px',
                                    transition: 'width 1s cubic-bezier(0.25, 0.46, 0.45, 0.94)', // Smoother animation
                                    width: `${barWidth}%`,
                                    background: isPositive ? 
                                        `linear-gradient(90deg, #dcfce7 0%, ${barColor} 100%)` : 
                                        `linear-gradient(90deg, #fee2e2 0%, ${barColor} 100%)`,
                                    boxShadow: `0 4px 8px ${isPositive ? 'rgba(16, 185, 129, 0.3)' : 'rgba(248, 113, 113, 0.3)'}`,
                                }}></div>
                            </div>

                            <span style={{ fontWeight: '700', color: isPositive ? '#10b981' : '#dc2626', textAlign: 'right' }}>
                                {isPositive ? '+' : ''}{d.contribution.toFixed(2)}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};


// --- NEW COMPARISON FEATURE IMPLEMENTATION (Enhanced Styling) ---
const CityComparisonFeature = ({ cities, API_BASE_URL, styles, setComparisonResults, comparisonResults }) => {
    // 1. State for up to 3 cities
    const [city1, setCity1] = useState('');
    const [city2, setCity2] = useState('');
    const [city3, setCity3] = useState('');
    
    // 2. State for results and loading
    // const [comparisonResults, setComparisonResults] = useState([]); // Array to hold results for 1, 2, or 3 cities - COMMENTED OUT as state is passed from parent
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Initialize cities once they are loaded in the parent component
    useEffect(() => {
        if (cities.length > 0) {
            setCity1(cities[0]);
            if (cities.length > 1) setCity2(cities[1]);
            if (cities.length > 2) setCity3(cities[2]);
        }
    }, [cities]);

    // Gather selected cities, filtering out empty strings
    const getSelectedCities = () => [city1, city2, city3].filter(city => city !== '');
    
    // 3. Handle Prediction Logic for multiple cities
    const handleComparison = async () => {
        const selectedCities = getSelectedCities();
        
        if (selectedCities.length < 2) {
            setError('Please select at least two cities to compare.');
            setComparisonResults([]);
            return;
        }

        setLoading(true);
        setComparisonResults([]);
        setError(null);

        try {
            // Note: In a real application, you'd likely hit a dedicated batch API endpoint.
            // Here, we simulate by calling the existing single-city API for each selection.
            const results = await Promise.all(
                selectedCities.map(city_name => 
                    fetch(`${API_BASE_URL}/predict-livability`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ city_name }),
                    })
                    .then(res => res.json().then(data => ({ ...data, ok: res.ok })))
                )
            );

            // Check if any request failed
            const failedResult = results.find(res => !res.ok);
            if (failedResult) {
                // If detail is an object with a "message", use that. Otherwise use detail or fallback.
                const errorMessage = (typeof failedResult.detail === 'object' && failedResult.detail.message) 
                                     ? failedResult.detail.message 
                                     : failedResult.detail || `Prediction failed for one or more cities.`;
                throw new Error(errorMessage);
            }

            setComparisonResults(results); 

        } catch (err) {
            console.error("Comparison Error:", err);
            setError(`Comparison failed: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };
    
    // UI rendering for the Comparison feature (Now a vertical stack)
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '40px' }}>
            
            {/* Control Card */}
            <div style={styles.comparisonControlSection}>
                <h2 style={{ color: '#5e548e', marginBottom: '25px', fontSize: '2em', borderBottom: '3px solid #e0d9ed', paddingBottom: '10px', fontWeight: '800' }}>
                    ⚖️ Compare Cities
                </h2>
                
                {[
                    { state: city1, setter: setCity1, label: 'City 1 ', color: COMPARISON_COLORS[0] },
                    { state: city2, setter: setCity2, label: 'City 2 ', color: COMPARISON_COLORS[1] },
                    { state: city3, setter: setCity3, label: 'City 3 ', color: COMPARISON_COLORS[2] },
                ].map(({ state, setter, label, color }, index) => (
                    <div key={index} style={{ marginBottom: '25px' }}>
                        <label style={{ display: 'block', marginBottom: '10px', fontWeight: '700', color: color, fontSize: '1.1em' }}>
                            {label}:
                        </label>
                        <select
                            value={state}
                            onChange={(e) => setter(e.target.value)}
                            disabled={cities.length === 0 || loading}
                            style={styles.customSelect(color)}
                        >
                            <option value="">--- Select a City (Optional) ---</option>
                            {cities.length > 0 && cities.map(city => (
                                <option key={city} value={city}>
                                    {city}
                                </option>
                            ))}
                        </select>
                    </div>
                ))}
            

                <button
                    onClick={handleComparison}
                    disabled={getSelectedCities().length < 2 || loading}
                    style={{ 
                        width: '100%', padding: '20px', 
                        background: 'linear-gradient(45deg, #1900ffff, #fa3131ff)', // Darker purple gradient
                        color: 'white', border: 'none', borderRadius: '15px', 
                        fontSize: '1.4em', fontWeight: 'bold', letterSpacing: '1px', 
                        boxShadow: '0 8px 20px rgba(94, 84, 142, 0.45)', transition: 'all 0.3s', 
                        marginTop: 'auto',
                        opacity: (getSelectedCities().length < 2 || loading) ? 0.6 : 1,
                        cursor: (getSelectedCities().length < 2 || loading) ? 'not-allowed' : 'pointer'
                    }}
                >
                    {loading ? 'COMPARING...' : `RUN COMPARISON`}
                </button>
            </div>
            
            {/* Error box shown below the controls */}
            {error && (
                <div style={{ 
                    color: '#dc2626', marginTop: '0px', padding: '20px', 
                    border: '2px solid #dc2626', backgroundColor: '#fee2e2', 
                    borderRadius: '15px', fontWeight: 'bold', boxShadow: '0 6px 15px rgba(220, 38, 38, 0.3)',
                    display: 'flex', alignItems: 'center', gap: '10px'
                }}>
                    <AlertTriangle className="w-6 h-6" /> 
                    <span>**API Error:** {error}</span>
                </div>
            )}

            {/* Comparison Results Card */}
            {comparisonResults.length > 0 && (
                <div style={styles.comparisonCard}>
                    <h2 style={{ color: '#0077b6', borderBottom: '0px solid #e0f2ff', paddingBottom: '0px', marginBottom: '10px', fontSize: '2.4em', fontWeight: '800' }}>
                        Comparison Results
                    </h2>
                    
                    <div style={{ display: 'flex', justifyContent: 'space-around', gap: '30px', padding: '25px', border: '2px solid #c7e0ff', borderRadius: '20px', backgroundColor: '#f5fbff' }}>
                        {comparisonResults.map((res, index) => (
                            <div key={res.city} style={{ flex: '1', textAlign: 'center', padding: '15px', borderRight: index < comparisonResults.length - 1 ? '2px dashed #a0c4ff' : 'none' }}>
                                <div style={{ color: COMPARISON_COLORS[index], fontSize: '1.2em', fontWeight: '600', marginBottom: '10px' }}>
                                    {res.city}
                                </div>
                                <div style={{ fontSize: '3em', fontWeight: '900', color: COMPARISON_COLORS[index], lineHeight: '1.1', margin: '10px 0' }}>
                                    {res.livability_score.toFixed(2)}
                                </div>
                                <div style={{ fontSize: '1.1em', color: '#6c757d', fontWeight: '600' }}>
                                    / 100
                                </div>
                            </div>
                        ))}
                    </div>
                    
                    {/* Comparison Bar Chart (Simplified) */}
                    <div style={{ marginTop: '10px', borderTop: '3px solid #e0e7ee', paddingTop: '20px' }}>
                        <h3 style={{ color: '#2c3e50', fontSize: '1.8em', marginBottom: '30px', fontWeight: '700' }}>
                            Visual Score Comparison
                        </h3>
                        {comparisonResults.map((res, index) => {
                            const score = res.livability_score;
                            const barWidth = (score / 100) * 95; // Max 95% width
                            const barColor = COMPARISON_COLORS[index];
                            
                            return (
                                <div key={res.city} style={{ marginBottom: '25px' }}>
                                    <div style={{ fontWeight: '700', color: barColor, marginBottom: '10px', fontSize: '1.2em' }}>
                                        {res.city}: {score.toFixed(2)}
                                    </div>
                                    <div style={{ position: 'relative', backgroundColor: '#eef2f7', borderRadius: '10px' }}>
                                        <div style={{
                                            height: '25px',
                                            borderRadius: '10px',
                                            transition: 'width 1.2s cubic-bezier(0.2, 0.8, 0.4, 1)',
                                            width: `${barWidth}%`,
                                            backgroundColor: barColor,
                                            opacity: 0.98,
                                            boxShadow: `0 4px 10px ${barColor}55`, // Deeper shadow
                                        }}></div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};


// --- NEW REPORT GENERATOR COMPONENT (Updated to center) ---
const ReportGenerator = ({ result, comparisonResults, cities }) => {
    
    // Function to generate and download the report
    const handleDownloadReport = () => {
        const timestamp = new Date().toLocaleString();
        
        let reportContent = `LIVSCORE Platform Analysis Report\n`;
        reportContent += `========================================================\n`;
        reportContent += `Generated On: ${timestamp}\n\n`;
        
        // --- 1. Main Prediction Result ---
        if (result) {
            reportContent += `[1. PRIMARY LIVABILITY PREDICTION]\n`;
            reportContent += `City: ${result.city}\n`;
            reportContent += `Livability Score: ${result.livability_score.toFixed(2)} / 100\n\n`;
            
            reportContent += `Top Feature Impact Breakdown (6 most influential factors):\n`;
            
            // Format breakdown data neatly
            const breakdownData = result.breakdown
                .map(d => ({
                    feature: d.feature.replace('_', ' ').charAt(0).toUpperCase() + d.feature.replace('_', ' ').slice(1),
                    contribution: parseFloat(d.contribution.toFixed(2)) 
                }))
                .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
                .slice(0, 6);
                
            breakdownData.forEach(d => {
                reportContent += `- ${d.feature.padEnd(20)}: ${d.contribution >= 0 ? '+' : ''}${d.contribution.toFixed(2)}\n`;
            });
            reportContent += `\n`;

            // Brief Analysis
            const maxPositive = breakdownData.find(d => d.contribution === Math.max(...breakdownData.map(c => c.contribution)));
            const maxNegative = breakdownData.find(d => d.contribution === Math.min(...breakdownData.map(c => c.contribution)));
            
            if (maxPositive && maxNegative) {
                reportContent += `Analysis Summary for ${result.city}:\n`;
                reportContent += `The score is strongly supported by the **${maxPositive.feature} factor (contribution: +${maxPositive.contribution.toFixed(2)}).\n`;
                reportContent += `The most challenging factor is **${maxNegative.feature} (contribution: ${maxNegative.contribution.toFixed(2)}).\n\n`;
            }
        } else {
            reportContent += `[1. PRIMARY LIVABILITY PREDICTION]\n`;
            reportContent += `No primary city prediction has been run.\n\n`;
        }

        // --- 2. Comparison Results ---
        if (comparisonResults.length > 0) {
            reportContent += `[2. CITY COMPARISON ANALYSIS]\n`;
            reportContent += `Cities Compared: ${comparisonResults.map(res => res.city).join(', ')}\n\n`;

            comparisonResults.sort((a, b) => b.livability_score - a.livability_score);

            reportContent += `*Comparative Scores:\n`;
            comparisonResults.forEach((res, index) => {
                reportContent += `${(index + 1)}. ${res.city.padEnd(20)}: **${res.livability_score.toFixed(2)}** / 100\n`;
            });
            
            reportContent += `\nComparison Insight:\n`;
            reportContent += `${comparisonResults[0].city} is the highest-ranked city with a score of ${comparisonResults[0].livability_score.toFixed(2)}.\n`;
            if (comparisonResults.length > 1) {
                reportContent += `${comparisonResults[comparisonResults.length - 1].city} is the lowest-ranked city in this comparison with a score of ${comparisonResults[comparisonResults.length - 1].livability_score.toFixed(2)}.\n\n`;
            }
        } else {
            reportContent += `[2. CITY COMPARISON ANALYSIS]\n`;
            reportContent += `No city comparison has been run.\n\n`;
        }
        
        // --- 3. Dataset Information ---
        reportContent += `[3. DATASET INFORMATION]\n`;
        reportContent += `Total cities in dataset: ${cities.length}\n`;
        reportContent += `Cities available: ${cities.slice(0, 10).join(', ')}... (and ${cities.length - 10} more)\n`;
        reportContent += `\n-- END OF REPORT --\n`;


        // Create and download the file
        const filename = `LIVSCORE_Report_${new Date().toISOString().slice(0, 10)}.txt`;
        const blob = new Blob([reportContent], { type: 'text/plain;charset=utf-8' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const isReadyToReport = result || comparisonResults.length > 0;

    return (
        <div style={{ 
            maxWidth: '1400px', // Inherit max width
            margin: '80px auto', // Center horizontally and add vertical margin
            textAlign: 'center' 
        }}>
            <div style={{ 
                ...styles.reportControlSection, 
                padding: '30px 40px', 
                display: 'inline-block', // Make the control card fit content and center
                width: 'auto' 
            }}>
                <h2 style={{ color: '#10b981', marginBottom: '20px', fontSize: '2em', borderBottom: '3px solid #dcfce7', paddingBottom: '10px', fontWeight: '800' }}>
                    📥 Generate Report
                </h2>
                
                
                <button
                    onClick={handleDownloadReport}
                    disabled={!isReadyToReport}
                    style={{ 
                        width: '450px', padding: '20px', 
                        background: isReadyToReport 
                            ? 'linear-gradient(45deg, #10b981, #17b998)' // Deeper Teal Green gradient
                            : '#ccc', 
                        color: 'white', border: 'none', borderRadius: '15px', 
                        fontSize: '1.2em', fontWeight: 'bold', letterSpacing: '1px', 
                        boxShadow: isReadyToReport 
                            ? '0 8px 20px rgba(16, 185, 129, 0.45)' 
                            : 'none', 
                        transition: 'all 0.3s',
                        opacity: isReadyToReport ? 1 : 0.6,
                        cursor: isReadyToReport ? 'pointer' : 'not-allowed',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px'
                    }}
                >
                    <Download className="w-6 h-6" />
                    {isReadyToReport ? 'DOWNLOAD FULL ANALYSIS (.txt)' : 'RUN A PREDICTION OR COMPARISON FIRST'}
                </button>
            </div>
        </div>
    );
};


// --- 5. MAIN PREDICTION COMPONENT (UPDATED STYLING) ---
const PredictionLivability = () => {
    const [cities, setCities] = useState([]);
    const [selectedCity, setSelectedCity] = useState('');
    const [result, setResult] = useState(null); 
    const [comparisonResults, setComparisonResults] = useState([]); // Added state for comparison results
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const navigate = useNavigate(); 

    // 1. Fetch the list of valid cities when the component mounts
    useEffect(() => {
        const fetchCities = async () => {
            setLoading(true);
            try {
                const response = await fetch(`${API_BASE_URL}/cities`);
                if (!response.ok) {
                    if (response.status === 503) {
                         throw new Error("API service unavailable. Check if the backend loaded 'livscore_with_target.csv'.");
                    }
                    throw new Error(`Failed to fetch city list (Status ${response.status}).`);
                }
                const data = await response.json();
                setCities(data);
                if (data.length > 0) {
                    setSelectedCity(data[0]);
                }
                setError(null); 
            } catch (err) {
                console.error("Error fetching cities:", err);
                setError(`Could not load city list: ${err.message}`);
            } finally {
                setLoading(false);
            }
        };
        fetchCities();
    }, []); 

    // 2. Handle the prediction request
    const handlePredict = async () => {
        if (!selectedCity) {
            setError('Please select a city.');
            return;
        }

        setLoading(true);
        setResult(null);
        setError(null);

        try {
            const response = await fetch(`${API_BASE_URL}/predict-livability`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ city_name: selectedCity }),
            });

            const responseData = await response.json();

            if (!response.ok) {
                const errorMessage = (typeof responseData.detail === 'object' && responseData.detail.message) 
                                     ? responseData.detail.message 
                                     : responseData.detail || `Prediction failed with status ${response.status}`;
                throw new Error(errorMessage);
            }

            setResult(responseData); 

        } catch (err) {
            console.error("Prediction Error:", err);
            setError(`Prediction failed: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };


    return (
        <React.Fragment> 
            {/* Pass navigate and setError down to the NavBar */}
            <NavBar navigate={navigate} setError={setError} /> 
            <div style={styles.pageWrapper}>
                <h1 style={{color: '#2c3e50', marginBottom: '60px', fontSize: '3em', fontWeight: '900', textAlign: 'center', marginTop: '15px', textShadow: '2px 2px 4px rgba(255, 255, 255, 0.9)'}}>City Livability Score Predictor 🏙️</h1>
                
                
                {/* --- TWO MAIN FEATURE COLUMNS: FIND CITY (LEFT) | COMPARE CITIES (RIGHT) --- */}
                <div style={styles.mainContentContainer}>
                    
                    {/* LEFT COLUMN: Find Your City (Prediction Controls + Results) */}
                    <div style={styles.featureColumn}>
                        
                        {/* 1. Prediction Controls Card */}
                        <div style={styles.controlSection}>
                            <h2 style={{ color: '#007bff', marginBottom: '25px', fontSize: '2em', borderBottom: '3px solid #e9ecef', paddingBottom: '10px', fontWeight: '800' }}>
                                Find Your City
                            </h2>
                            <label htmlFor="city-select" style={{display: 'block', marginBottom: '10px', fontWeight: '700', color: '#34495e', fontSize: '1.2em'}}>
                                Select City:
                            </label>
                            <select
                                id="city-select"
                                value={selectedCity}
                                onChange={(e) => setSelectedCity(e.target.value)}
                                disabled={cities.length === 0 || loading}
                                style={{...styles.customSelect('#007bff'), marginBottom: '35px'}} // Applying custom select style
                            >
                                {cities.length > 0 ? (
                                    cities.map(city => (
                                        <option key={city} value={city}>
                                            {city}
                                        </option>
                                    ))
                                ) : (
                                    <option value="">{loading ? "Loading Cities..." : "No cities available"}</option>
                                )}
                            </select>
                        

                            <button
                                onClick={handlePredict}
                                disabled={!selectedCity || loading}
                                style={{ 
                                    width: '100%', padding: '20px', 
                                    background: 'linear-gradient(45deg, #007bff, #0056b3)', // Darker blue gradient
                                    color: 'white', border: 'none', borderRadius: '15px', 
                                    fontSize: '1.4em', fontWeight: 'bold', letterSpacing: '1px', 
                                    boxShadow: '0 8px 20px rgba(0, 123, 255, 0.45)', transition: 'all 0.3s',
                                    opacity: (!selectedCity || loading) ? 0.6 : 1,
                                    cursor: loading ? 'not-allowed' : 'pointer',
                                    marginTop: 'auto', // Pushed button to the bottom of the flex container (controlSection)
                                }}
                            >
                                {loading && !result ? 'CALCULATING...' : `GET LIVABILITY SCORE`}
                            </button>
                        </div>
                        
                        {/* 2. Error box (Primary Prediction) */}
                        {error && (
                            <div style={{ 
                                color: '#dc2626', marginTop: '0px', padding: '20px', 
                                border: '2px solid #dc2626', backgroundColor: '#fee2e2', 
                                borderRadius: '15px', fontWeight: 'bold', boxShadow: '0 6px 15px rgba(220, 38, 38, 0.3)',
                                display: 'flex', alignItems: 'center', gap: '10px'
                            }}>
                                <AlertTriangle className="w-6 h-6" /> 
                                <span>**API Error:** {error}</span>
                            </div>
                        )}
                        
                        {/* 3. Prediction Results Card */}
                        {result && (
                            <div style={styles.resultCard}>
                                <h2 style={{ color: '#10b981', borderBottom: '3px solid #dcfce7', paddingBottom: '15px', marginBottom: '40px', fontSize: '2.2em', fontWeight: '800' }}>
                                    Prediction for {result.city}
                                </h2>
                                
                                {/* --- Primary Score --- */}
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '50px', background: 'linear-gradient(90deg, #f0fff0, #ffffff)', padding: '30px', borderRadius: '20px', border: '2px solid #dcfce7', boxShadow: '0 5px 15px rgba(16, 185, 129, 0.1)' }}>
                                    <span style={{ fontSize: '1.8em', color: '#34495e', fontWeight: '600' }}>Livability Score:</span>
                                    <span style={styles.scoreText}>
                                        {result.livability_score.toFixed(2)} 
                                    </span>
                                    <span style={{ fontSize: '1.7em', color: '#10b981', fontWeight: '700' }}>/ 100</span>
                                </div>
                                
                                {/* --- Feature Contribution Chart --- */}
                                <StyledBreakdownChart breakdownData={result.breakdown} />
                            </div>
                        )}
                        
                    </div> 
                    
                    
                    {/* RIGHT COLUMN: Compare Cities (Comparison Feature Component) */}
                    <div style={styles.featureColumn}>
                        <CityComparisonFeature 
                            cities={cities} 
                            API_BASE_URL={API_BASE_URL} 
                            styles={styles} 
                            setComparisonResults={setComparisonResults} 
                            comparisonResults={comparisonResults} 
                        />
                    </div>
                    
                </div>
                
                {/* --- REPORT GENERATION FEATURE (CENTERED BELOW) --- */}
                <ReportGenerator
                    result={result}
                    comparisonResults={comparisonResults}
                    cities={cities}
                />

            </div>
            <Footer />
        </React.Fragment>
    );
};

// Export the component with the correct name: PredictionLivability
export default PredictionLivability;