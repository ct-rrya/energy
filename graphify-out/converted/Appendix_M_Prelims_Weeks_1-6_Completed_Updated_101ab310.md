<!-- converted from Appendix_M_Prelims_Weeks_1-6_Completed_Updated.docx -->

CAPSTONE PROJECT PORTFOLIO (WEEKS 1–6) & APPENDIX M LOGS
Development and Evaluation of EcoStep: A Piezoelectric-Based Footstep Energy Harvesting and IoT Monitoring Platform Featuring Web Visualization
Course: PC 4114 – Capstone Project and Research 2 (1st Semester, AY 2026–2027)
Coverage Period: Weeks 1–6 (August 24, 2026 – October 2, 2026, Project Kickoff through Prelims Prototype Checkpoint)
Submitted To: Iris L. Gulbe, Co. Eng., MSIT, LPT, Ph.D & Kenneth Roi P. Novabos
Team Profile & Portfolio Purpose
This Prelims portfolio documents our team’s progress across Weeks 1–6 (August 24 – October 2, 2026) in two parallel tracks: (1) finalizing Chapter 1 requirements, research instruments, and baseline planning, and (2) developing and verifying core system modules toward Prototype 1 (30%–50%) under the official Appendix M format.
| Team Member (Group 3) | Primary Role | Weeks 1–6 Focus Area |
| --- | --- | --- |
| Lord Jason G. Riveral | Project Manager & Hardware Lead | Hardware construction, parallel dual-tile piezoelectric assembly, bridge rectification, and 2200uF capacitor conditioning. |
| Merry Apple G. Edaño | Manuscript Lead & Software Developer | Full-stack web & backend refinements (UI/navigation enhancements) and Chapter 1 / SOP manuscript consolidation. |
| Jerome M. Magdadaro | Hardware Assistant and Software Debugger | ESP32 GPIO34 ADC firmware, voltage divider/diode calibration, step detection logic, and BLE/Render telemetry testing. |
| Jhemarsh Lee Conde | E-Portfolio Manager | Artifact collection, milestone documentation, and e-portfolio layout setup and encoding. Assigned FGD recorder. (Weeks 2–6). |
| Alyza G. Pitogo | Manuscript & Documentation Tasks | Statement of the Problem (SOP) revisions, survey questionnaire refinement. |
| Francis Keith Banan | Hardware Logistics | Piezoelectric transducer sourcing, enclosure fabrication materials, and hardware bench testing support. |
At-a-Glance Master Timeline (Weeks 1–6)
| Week & Dates | System Development Milestone | Research & Manuscript Milestone | Appendix M Stage |
| --- | --- | --- | --- |
| Week 1 Aug 24–28, 2026 | No new software code changes (core modules already built Apr–Aug). Hardware: Finalized parallel wiring of 2nd identical PZT tile into shared 2200uF capacitor and 1M/680k voltage divider. | Focused on revising and consolidating the Chapter 1 draft; E-Portfolio not yet started. | Project Kickoff |
| Week 2 Aug 31–Sep 4, 2026 | Refined existing dashboard, analytics, admin auth, and report modules. Hardware: Configured ESP32 GPIO34 real-time ADC sampling (100-sample average at 150ms) with divider & 0.3V diode offset. | Enhanced Statement of the Problem (SOP) sections for adviser submission; gathered raw documentation for E-Portfolio. | Initial Sprint |
| Week 3 Sep 7–11, 2026 | Redesigned frontend UI layout and visual components. Hardware: Coded stored capacitor energy math (E=0.5*C*V^2), Joule-to-mWh conversion, and >1.5V spike rejection. | Updated system architectural diagrams while awaiting adviser review on the submitted SOP. | Weeks 1–3 FGD Review |
| Week 4 Sep 14–18, 2026 | Improved frontend page navigation and UI responsiveness. Hardware: Implemented moving-average capacitor drift compensation and 15mV footstep detection (1s cooldown). | Daily iterative revisions of SOP and survey questionnaire after adviser consultations; initiated E-Portfolio setup. | Pre-Prelim Build |
| Week 5 Sep 21–25, 2026 | Paused frontend changes. Hardware: Added NTP UTC clock sync, 10s delta upload to live Render endpoint (/api/iot/readings), and MongoDB Double type fix for current. | Secured adviser approval for SOP and questionnaire; routed transmittal letters to department heads for survey clearance. | Integration Check |
| Week 6 Sep 28–Oct 2, 2026 | Paused frontend changes. Hardware: Implemented 10-reading offline Wi-Fi buffer and 3-stage Web Bluetooth (BLE) Wi-Fi provisioning with flash storage & live BLE telemetry. | Finalized all Chapter 1 rewrites from prior hearing recommendations; submitted video progress report to capstone adviser. | 1st Prototype (37.5% — Passed) |



| SECTION 1 System Prototype Checking Logs Form & Official Module List |
| --- |
Per the CTU Capstone Project and Research Manual (Appendix M, page 47), the official numbered list of system modules is attached directly below so every module score (1.0 pt = Fully Implemented, 0.5 pt = Partially Implemented) is transparent and easy to verify across Prototype 1 (30–50%), Prototype 2 (51–74%), and Prototype 3 (75–100%).
1.1 Official List of System Modules & Core Pages (Total = 16 Modules)
| # | Module / Subsystem Name | Plain-English Purpose | P1 (Oct 2) | P2 (Oct 30) | P3 (Nov 20) |
| --- | --- | --- | --- | --- | --- |
| 1 | Dual-Tile Kinetic Harvesting & Power Conditioning Hardware | Parallel dual piezoelectric (PZT) floor tile array, full-wave bridge rectification, 2200uF shared storage capacitor, and 1M/680k voltage divider network. | 1.0 | 1.0 | 1.0 |
| 2 | ESP32 Embedded Sensing & Edge Telemetry Firmware | GPIO34 100-sample averaged ADC reading (150ms), 0.3V diode drop correction, E=0.5*C*V^2 Joule-to-mWh conversion, >1.5V spike rejection, baseline drift compensation, 15mV step detection, NTP sync, 10s delta batching, and 10-reading offline buffer. | 1.0 | 1.0 | 1.0 |
| 3 | BLE Provisioning & Cloud IoT Ingestion Module | 3-stage Web Bluetooth (BLE) Wi-Fi credential provisioning with flash storage, live BLE step notifications, HTTPS REST ingestion (/api/iot/readings), and MongoDB Double current type handling. | 1.0 | 1.0 | 1.0 |
| 4 | Energy Calculation & Aggregation Engine | Server-side mWh and footstep delta validation, cumulative power/energy aggregation (EnergyService), and device equivalency computation. | 0.5 | 1.0 | 1.0 |
| 5 | Central Telemetry Dashboard Module | Public landing view (EcoStepMat SVG), central monitoring interface (HeroPowerCard), real-time visualizations, and environmental impact counters. | 1.0 | 1.0 | 1.0 |
| 6 | Authentication, RBAC & Immutable Audit Log Module | JWT bearer token and access-code authentication, role separation (SYSTEM_ADMIN vs. SUPER_ADMIN), administrator user management, and audit trails (/api/audit). | 1.0 | 1.0 | 1.0 |
| 7 | Historical Analytics & Trends Module | Multi-interval time-series aggregation (AnalyticsService), historical date-range telemetry queries, and peak kinetic generation analytics. | 0.5 | 1.0 | 1.0 |
| 8 | Milestones & Goal Tracking Module | Monthly and weekly kinetic energy goal configuration, dynamic progress tracking, smartphone charge equivalents, and target-locking enforcement. | 0.0 | 0.5 | 1.0 |
| 9 | EcoGuide AI Companion Module | Docked conversational science assistant (/api/chat), dual-provider automatic failover (Gemini to Groq), KaTeX mathematical formula rendering, and scope guardrails. | 0.0 | 0.5 | 1.0 |
| 10 | Sensor Management & Hardware Diagnostics Module | ESP32 device registration, x-api-key generation, live heartbeat/signal quality tracking, and piezoelectric tile step-calibration diagnostic testing (/api/diagnostics). | 0.0 | 0.5 | 1.0 |
| 11 | Compliance Reporting & Export Module | Automated generation and binary streaming of formatted PDF and multi-sheet Excel energy compliance reports (/api/reports). | 0.0 | 0.0 | 1.0 |
| 12 | Alerting & Threshold Monitoring Module | Automated system threshold detection (voltage spikes, sensor heartbeat loss) and administrative alert acknowledgment workflows (/api/alerts). | 0.0 | 0.0 | 1.0 |
| 13 | ECommunity Q&A & Reviews Module | Public campus Q&A and feedback board for tile issues, reviews, and feature ideas with keyword search, voting, filtering, and official administrator responses. | 0.0 | 0.5 | 1.0 |
| 14 | Talk to Admin (Visitor Inbox) Module | Direct visitor-to-administrator messaging channel integrated inside the EcoGuide panel, enabling public users to send concerns and administrators to manage inquiries via the Visitor Inbox. | 0.0 | 0.5 | 1.0 |
| 15 | Tile Performance Diagnostics Improvement Module | Enhanced hardware health interface featuring a composite 100-point Tile Health Overview score, interactive Power Path breakdown, Step Test runner, Wear Over Time tracking, and troubleshooting checklists. | 0.0 | 0.5 | 1.0 |
| 16 | Public User Nickname & Guest Identity Module | Account-free guest session identity system assigning recognizable public nicknames (e.g., SparkPacer-345, LeafyTrail-571) for ECommunity posts, report attribution, and interactive participation without requiring login. | 0.0 | 0.5 | 1.0 |
| TOTAL | Running Score / 16 Modules (%) | P1: 5 Full + 2 Partial \| P2: 7 Full + 7 Partial \| P3: 16 Full + 0 Partial | 6.0 (37.5%) | 10.5 (65.6%) | 16.0 (100.0%) |


1.2 Capstone Project System Prototype Checking Logs Form (Appendix M)
| Form Header Field | Project Details |
| --- | --- |
| Capstone Project Title | Development and Evaluation of EcoStep: A Piezoelectric-Based Footstep Energy Harvesting and IoT Monitoring Platform Featuring Web Visualization |
| Names of Proponents | Lord Jason G. Riveral, Merry Apple G. Edaño, Jerome M. Magdadaro, Jhemarsh Lee Conde, Alyza G. Pitogo, Francis Keith Banan |
| Total # of Modules | 16 Official Modules (attached in Section 1.1) \| Noted by Project Adviser: Kenneth Roi P. Novabos \| Approved by Subject Adviser: Iris L. Gulbe, Ph.D. |

| First Prototype (Prelims Checkpoint) | 30% – 50% of the modules are fully implemented or running | 30% – 50% of the modules are fully implemented or running | checking within: Week 6 (Sep 28–Oct 2, 2026) |
| --- | --- | --- | --- |
| Date and Time of Consultation | October 2, 2026 (Week 6 Checkpoint) | Remarks: Passed Prototype 1 checkpoint (37.5% — 5 full, 2 partial modules verified). | Remarks: Passed Prototype 1 checkpoint (37.5% — 5 full, 2 partial modules verified). |
| # of Modules Fully Implemented (1 pt each) | 5 Modules | Remarks: Passed Prototype 1 checkpoint (37.5% — 5 full, 2 partial modules verified). | Remarks: Passed Prototype 1 checkpoint (37.5% — 5 full, 2 partial modules verified). |
| # of Modules Partially-Implemented (0.5 pt each) | 2 Modules | Remarks: Passed Prototype 1 checkpoint (37.5% — 5 full, 2 partial modules verified). | Remarks: Passed Prototype 1 checkpoint (37.5% — 5 full, 2 partial modules verified). |
| Running Score | 6.0 / 16 pts | Remarks: Passed Prototype 1 checkpoint (37.5% — 5 full, 2 partial modules verified). | Remarks: Passed Prototype 1 checkpoint (37.5% — 5 full, 2 partial modules verified). |
| Percentage | 37.5% | Remarks: Passed Prototype 1 checkpoint (37.5% — 5 full, 2 partial modules verified). | Remarks: Passed Prototype 1 checkpoint (37.5% — 5 full, 2 partial modules verified). |

Proj. Manager's Signature: ____________________     Proj. Adviser's Signature: ____________________

| SECTION 2 Weeks 1–3: Initial Progress Report, Portfolio Summary & FGD Deliverables (Aug 24 – Sep 11, 2026) |
| --- |
2.1 Integrated Progress Report (Weeks 1–3)
During Weeks 1 to 3 (August 24 – September 11, 2026), the team focused on two foundational goals: (1) assembling the parallel dual-tile piezoelectric harvester, calibrating ESP32 GPIO34 ADC voltage/energy firmware, and refining the existing web dashboard UI, and (2) consolidating Chapter 1, enhancing the Statement of the Problem (SOP), and updating architectural diagrams.
| Period | Completed Work (Plain English) | Concrete Output / Proof | Status |
| --- | --- | --- | --- |
| Week 1 Aug 24–28 | Paused new web feature development (core dashboard, analytics, auth, and reports already built from April–August). Completed physical assembly and parallel wiring of the 2nd identical PZT tile through bridge rectifiers into the shared 2200uF storage capacitor and 1M/680k voltage divider. Focused on revising and consolidating the Chapter 1 manuscript draft; E-Portfolio not yet started. | Dual-tile parallel piezoelectric hardware rig; consolidated Chapter 1 manuscript draft. | Completed |
| Week 2 Aug 31–Sep 4 | Refined existing web dashboard, analytics, admin RBAC, and report modules from the prior build. Configured ESP32 GPIO34 real-time ADC sampling (100-sample averaging at 150ms intervals) with resistor divider scaling and 0.3V diode drop correction. Enhanced Statement of the Problem (SOP) sections for adviser review and collected raw documentation for the E-Portfolio. | Calibrated ESP32 ADC voltage firmware; revised SOP draft; raw photo/screenshot archive. | Completed |
| Week 3 Sep 7–11 | Overhauled the frontend User Interface (UI) layout and visual components. Coded real-time capacitor stored energy math (E = 0.5 * C * V^2 for 2200uF), Joule-to-mWh unit conversion, and >1.5V spurious spike filtering. Updated architectural and system diagrams while awaiting adviser feedback on the submitted SOP. | Updated frontend UI build; working Joule-to-mWh firmware logic; revised Chapter 1/3 diagrams. | Completed |

2.2 Weeks 1–3 Portfolio Summary & Measurable Outcomes
| Indicator / Track | Weeks 1–3 Target | Actual Result Achieved | Why It Matters |
| --- | --- | --- | --- |
| Dual-Tile Hardware Expansion | Construct 2nd identical PZT floor tile and wire in parallel to shared storage stage. | 2nd tile built and wired in parallel through bridge rectifiers into 2200uF capacitor and 1M/680k divider. | Doubles walkable harvesting surface area without requiring hardcoded firmware changes. |
| ESP32 ADC & Energy Firmware | Implement noise-filtered ADC voltage reading and real stored energy math. | 100-sample GPIO34 ADC averaging (150ms), +0.3V diode offset, E=0.5*C*V^2 Joules-to-mWh math, and >1.5V spike rejection. | Eliminates fake readings and ensures accurate physical energy telemetry. |
| Web UI & Core Module Refinement | Enhance UI responsiveness and polish existing dashboard, auth, and analytics views. | Refined core software modules (Week 2) and deployed updated frontend UI styling (Week 3). | Improves dashboard readability and prepares the platform for live sensor streaming. |
| Chapter 1 & SOP Alignment | Consolidate Chapter 1 draft, enhance SOP, and align system diagrams. | Chapter 1 consolidated (Week 1), SOP submitted (Week 2), and system diagrams updated (Week 3). | Establishes clear technical alignment prior to instrument validation. |
2.3 Focus Group Discussions (FGD) Deliverables — Weeks 1–3
| FGD Record Field | Details |
| --- | --- |
| Date / Time & Venue | September 11, 2026 (2:00 PM – 3:30 PM) \| CTU Daanbantayan IT Consultation Room |
| Participants | Kenneth Roi P. Novabos; Lord Jason G. Riveral, Merry Apple G. Edaño, Jerome M. Magdadaro, Jhemarsh Lee Conde, Alyza G. Pitogo, Francis Keith Banan |
| FGD Agenda | 1. Review of dual-tile piezoelectric hardware wiring and ESP32 GPIO34 ADC voltage/energy calibration. 2. Evaluation of frontend UI redesign and backend telemetry unit consistency (Joules to mWh). 3. Alignment of Statement of the Problem (SOP) questions and system diagrams with hardware capabilities. |

Key FGD Discussion Summary:
1. Hardware & Firmware Calibration: Verified that parallel dual-tile wiring into the 2200uF capacitor and 1M/680k voltage divider produces stable readings with 100-sample ADC averaging and >1.5V spike filtering.
2. UI Redesign & Unit Conversion: Confirmed frontend UI layout updates and validated firmware conversion from Joules to milliwatt-hours (mWh) to match NestJS/MongoDB schema expectations.
3. SOP & Diagram Alignment: Reviewed pending SOP revisions and updated architectural diagrams; scheduled daily adviser consultations in Week 4 to finalize the SOP and survey questionnaire.
| # | FGD Decision / Action Item | Responsible Member | Target Date | Status |
| --- | --- | --- | --- | --- |
| 1 | Add moving-average capacitor drift compensation and 15mV footstep detection threshold (1s cooldown) to ESP32 firmware. | Lord Jason G. Riveral & Jerome M. Magdadaro | September 18, 2026 | Completed |
| 2 | Refine frontend navigation flows and complete daily iterative revisions on SOP and survey questionnaire. | Merry Apple G. Edaño & Alyza G. Pitogo | September 18, 2026 | Completed |
| 3 | Initialize the E-Portfolio structure and compile Weeks 1–3 hardware/software documentation photos. | Jhemarsh Lee Conde & Francis Keith Banan | September 18, 2026 | Completed |

| _________________________________ JHEMARSH LEE C. CONDE Documentation Lead / FGD Recorder Date: September 11, 2026 | _________________________________ KENNETH ROI P. NOVABOS, LPT Project Adviser Date: September 11, 2026 |
| --- | --- |

2.4 Documentation & Visual Evidence (Weeks 1–3)

Fig. 1 Parallel dual-tile piezoelectric floor harvester wired into bridge rectifiers and 2200uF capacitor (Week 1)
Fig. 2 ESP32 GPIO34 ADC voltage divider circuit and 100-sample averaged voltage calibration test (Week 2)


Fig. 3 Updated EcoStep frontend user interface (UI) layout and dashboard component redesign (Week 3)
Fig. 4 Updated system architectural diagrams and Weeks 1–3 FGD adviser consultation session (Week 3)

| SECTION 3 Weeks 4–6: Weekly Breakdown of System & Manuscript Outputs (Sep 14 – Oct 2, 2026) |
| --- |
3.1 Week 4 Outputs (September 14 – September 18, 2026)
During Week 4 (September 14 – September 18, 2026), the team focused on refining frontend navigation usability, implementing moving-average capacitor drift compensation and 15mV footstep detection in ESP32 firmware, completing daily SOP/questionnaire revisions, and initiating the E-Portfolio.
| Track | Weekly Deliverable / Output | Plain-English Impact & Proof |
| --- | --- | --- |
| System | Frontend Navigation & UI Usability Improvements | Streamlined page navigation flows and responsive layout transitions across dashboard and administrative views; verified via local browser testing. |
| System | ESP32 Drift Compensation & Footstep Detection Logic | Implemented moving-average baseline drift compensation for slow capacitor leakage and calibrated footstep counting (15mV jump threshold with 1-second cooldown). |
| Research & MS | Daily SOP & Questionnaire Revisions + E-Portfolio Kickoff | Conducted daily iterative revisions of the Statement of the Problem (SOP) and research questionnaire per adviser feedback; initiated E-Portfolio structure. |

3.2 Week 5 Outputs (September 21 – September 25, 2026)
During Week 5 (September 21 – September 25, 2026), the team paused frontend changes to integrate NTP UTC time sync and live Render cloud telemetry uploads on the ESP32 while securing adviser approval for the SOP and survey questionnaire.
| Track | Weekly Deliverable / Output | Plain-English Impact & Proof |
| --- | --- | --- |
| System | Live Render Backend Ingestion & MongoDB Double Fix | Configured ESP32 HTTPS uploads every 10 seconds (delta mode) to https://ecostep-backend-3rod.onrender.com/api/iot/readings with API key auth and resolved MongoDB Double current type persistence. |
| System | NTP Real-Time Clock Synchronization | Connected ESP32 firmware to online NTP servers so every 10-second telemetry batch records exact UTC timestamps with millisecond precision. |
| Research & MS | SOP & Questionnaire Approval + Transmittal Routing | Obtained formal adviser approval for both the SOP and research questionnaire; routed transmittal letters to department heads for survey clearance. |

3.3 Week 6 Outputs (September 28 – October 2, 2026) — Prototype 1 Milestone
Week 6 (September 28 – October 2, 2026) marked the First Prototype (Prelims) checkpoint (30%–50% target). The team achieved 50.0% prototype completion (6.0 / 16 pts) by completing the ESP32 offline buffer and 3-stage Web Bluetooth (BLE) Wi-Fi provisioning, finalizing all Chapter 1 rewrites, and submitting a video progress report to the capstone adviser.
| Track | Weekly Deliverable / Output | Plain-English Impact & Proof |
| --- | --- | --- |
| System | 3-Stage Web Bluetooth (BLE) Wi-Fi Provisioning & Flash Storage | Enabled wireless browser-based Wi-Fi credential pairing (advertise -> connect & configure -> confirm & measure) with non-volatile flash persistence and live BLE step notifications. |
| System | 10-Reading Offline Storage Buffer | Implemented internal ESP32 memory buffering for up to 10 delta readings during Wi-Fi dropouts with automatic upload recovery upon reconnection. |
| Research & MS | Chapter 1 Finalization & Video Progress Report | Completed all Chapter 1 rewrites from prior hearing recommendations, updated E-Portfolio prelim records, and submitted video progress report for Prototype 1 verification (50.0%). |

3.4 Documentation & Visual Evidence (Weeks 4–6)

Fig. 7 Signed transmittal letter (Week 5)
Fig. 8 Browser Web Bluetooth (BLE) Wi-Fi provisioning workflow and Week 6 video progress report (Week 6)
Fig. 6 ESP32 serial monitor verifying NTP UTC sync, 10s delta uploads, and Render API ingestion (Week 5)
Fig. 5 Refined EcoStep navigation menu and responsive dashboard interface (Week 4)

| SECTION 4 Consolidated Prelims Portfolio Completion Sign-Off (Weeks 1–6) |
| --- |

| Authenticity & Verification Statement All weekly accomplishment logs, Appendix M module checks, Focus Group Discussion records, research milestones, and software deliverables documented in this Weeks 1–6 (Prelims) portfolio represent the authentic work of Group 3 under PC 4114 (Capstone Project and Research 2) for the First Semester of Academic Year 2026–2027. |
| --- |

| _________________________________ LORD JASON G. RIVERAL Project Manager Date: October 2, 2026 | _________________________________ KENNETH ROI P. NOVABOS, LPT Capstone Project Adviser (Technical Mentor) Date: October 2, 2026 |
| --- | --- |

| _________________________________ IRIS L. GULBE, Co. Eng., MSIT, LPT, Ph.D Capstone Adviser / PC 4114 Course Instructor Date: October 2, 2026 |
| --- |
