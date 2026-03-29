import React, { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import "react-datepicker/dist/react-datepicker.css";

const AdminDashboard = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDates, setSelectedDates] = useState({});

  const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbz8FOmsagr-QbzsKRcm064fWHnjNQKDJU7AodPbIpLk_al56T5AtPPnP4shPEzOzrGR/exec";

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const response = await fetch(SCRIPT_URL);
      const data = await response.json();
      setLeads(data);
    } catch (error) { console.error(error); }
    setLoading(false);
  };

  useEffect(() => { fetchLeads(); }, []);

  const handleTempDateChange = (rowId, date) => {
    setSelectedDates(prev => ({ ...prev, [rowId]: date }));
  };

  const confirmBooking = async (rowId) => {
    const dateToSave = selectedDates[rowId];
    if (!dateToSave) return;

    const isoDateString = dateToSave.toISOString();

    // 1. Update UI immediately (No more "Saving..." alerts!)
    setLeads(prevLeads => 
      prevLeads.map(lead => 
        lead.rowId === rowId 
          ? { ...lead, bookingstatus: 'Booked', appointmentdate: isoDateString } 
          : lead
      )
    );

    // 2. Remove the "Confirm" button immediately
    setSelectedDates(prev => {
      const newState = { ...prev };
      delete newState[rowId];
      return newState;
    });

    // 3. Send to Google Sheets in the background
    try {
      await fetch(SCRIPT_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rowId: rowId,
          appointmentDate: isoDateString
        })
      });
      
      // Auto-refresh the list after 5 seconds to sync perfectly
      setTimeout(fetchLeads, 5000);
    } catch (error) {
      console.error("Sync failed:", error);
      fetchLeads(); 
    }
  };

  return (
    <div style={containerStyle}>
      <header style={headerStyle}>
        <h2>Fixitpro Admin CRM</h2>
        <button onClick={fetchLeads} style={refreshBtn}>🔄 Refresh</button>
      </header>

      {loading ? <p>Loading leads...</p> : (
        <table style={tableStyle}>
          <thead>
            <tr style={theadStyle}>
              <th style={cellStyle}>Name</th>
              <th style={cellStyle}>Location</th>
              <th style={cellStyle}>Schedule</th>
              <th style={cellStyle}>Status</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((lead) => (
              <tr key={lead.rowId} style={rowStyle}>
                <td style={cellStyle}><strong>{lead.name}</strong></td>
                <td style={cellStyle}>{lead.location}</td>
                <td style={cellStyle}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <DatePicker
                      selected={
                        selectedDates[lead.rowId] 
                          ? selectedDates[lead.rowId] 
                          : (lead.appointmentdate ? new Date(lead.appointmentdate) : null)
                      }
                      onChange={(date) => handleTempDateChange(lead.rowId, date)}
                      showTimeSelect
                      timeIntervals={15}
                      dateFormat="MMMM d, yyyy h:mm aa"
                      placeholderText="Select Date & Time"
                      customInput={<input style={inputStyle} />}
                    />
                    {selectedDates[lead.rowId] && (
                      <button onClick={() => confirmBooking(lead.rowId)} style={confirmBtn}>
                        Confirm
                      </button>
                    )}
                  </div>
                </td>
                <td style={cellStyle}>
                  <span style={{
                    padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold',
                    backgroundColor: lead.bookingstatus === 'Booked' ? '#d4edda' : '#fff3cd',
                    color: lead.bookingstatus === 'Booked' ? '#155724' : '#856404'
                  }}>
                    {lead.bookingstatus || 'NEW'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

const containerStyle = { padding: '30px', backgroundColor: '#f4f7f6', minHeight: '100vh' };
const headerStyle = { display: 'flex', justifyContent: 'space-between', marginBottom: '20px' };
const tableStyle = { width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '8px', overflow: 'hidden' };
const theadStyle = { backgroundColor: '#2c3e50', color: '#fff' };
const cellStyle = { padding: '15px' };
const rowStyle = { borderBottom: '1px solid #ddd' };
const inputStyle = { padding: '8px', borderRadius: '4px', border: '1px solid #ccc', width: '220px' };
const refreshBtn = { backgroundColor: '#3498db', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '5px', cursor: 'pointer' };
const confirmBtn = { backgroundColor: '#27ae60', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' };

export default AdminDashboard;