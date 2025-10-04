import React, { useState, useEffect } from 'react';


const ReportList = () => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchReports = async () => {
            try {
                const response = await reportService.getReports();
                setReports(response.data);
                setLoading(false);
            } catch (error) {
                console.error('Error fetching reports:', error);
                setLoading(false);
            }
        };

        fetchReports();
    }, []);

    if (loading) return <div>Loading reports...</div>;

    return (
        <div>
            <h2>Teaching Reports</h2>
            {reports.map(report => (
                <div key={report.id} style={{ border: '1px solid #ccc', margin: '10px', padding: '10px' }}>
                    <h3>{report.topic_taught}</h3>
                    <p><strong>Lecturer:</strong> {report.lecturer_name}</p>
                    <p><strong>Course:</strong> {report.course_name}</p>
                    <p><strong>Class:</strong> {report.class_name}</p>
                    <p><strong>Students Present:</strong> {report.actual_students_present}</p>
                    <p><strong>Outcomes:</strong> {report.learning_outcomes}</p>
                </div>
            ))}
        </div>
    );
};

export default ReportList;