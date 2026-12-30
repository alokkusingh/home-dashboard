import React, {Component} from 'react';
import './css/App.css';
import './css/RefreshGoogleSheets.css';
import {refreshSheet} from './api/GSheetAPIManager.js'
import {Divider, Icon, Label, Segment} from 'semantic-ui-react'
import {subscribeForEventJson} from './api/EventAPIManager.js'


class RefreshGoogleSheets extends Component {

    state = {
        expenseRefreshInProgress: false,
        taxRefreshInProgress: false,
        investmentRefreshInProgress: false,
        estateRefreshInProgress: false,
        timelineRefreshInProgress: false
    }


    // Function to process each chunk of data
    eventCallback = async (data) => {
    };

    refreshExpenseGSheet = async (e) => {
        this.setState({expenseRefreshInProgress: true});
        try {
            await refreshSheet('expense');
        } catch (err) {
            alert("Expense Refresh failed, error: " + err);
        }
        this.setState({expenseRefreshInProgress: false});
    }
    refreshTaxGSheet = async (e) => {
        this.setState({taxRefreshInProgress: true});
        subscribeForEventJson("abc");
        try {
            await refreshSheet('tax');
        } catch (err) {
            alert("Tax Refresh failed, error: " + err);
        }
        this.setState({taxRefreshInProgress: false});
    }
    refreshInvestmentGSheet = async (e) => {
        this.setState({investmentRefreshInProgress: true});
        try {
            await refreshSheet('investment');
        } catch (err) {
            alert("Investment Refresh failed, error: " + err);
        }
        this.setState({investmentRefreshInProgress: false});
    }
    refreshEstateGSheet = async (e) => {
        this.setState({estateRefreshInProgress: true});
        try {
            await refreshSheet('odion/transactions');
        } catch (err) {
            alert("Estate Refresh failed, error: " + err);
        }
        this.setState({estateRefreshInProgress: false});
    }
    refreshTimelineGSheet = async (e) => {
        this.setState({timelineRefreshInProgress: true});
        try {
            await refreshSheet('events/life');
        } catch (err) {
            alert("Timeline Refresh failed, error: " + err);
        }
        this.setState({timelineRefreshInProgress: false});
    }

    render() {
        const {
            expenseRefreshInProgress,
            taxRefreshInProgress,
            investmentRefreshInProgress,
            estateRefreshInProgress,
            timelineRefreshInProgress
        } = this.state
        const refreshActions = [
            {
                id: 'expense',
                label: 'Expense',
                description: 'Expense records',
                inProgress: expenseRefreshInProgress,
                onClick: this.refreshExpenseGSheet
            },
            {
                id: 'investment',
                label: 'Investment',
                description: 'Investment records',
                inProgress: investmentRefreshInProgress,
                onClick: this.refreshInvestmentGSheet
            },
            {
                id: 'estate',
                label: 'Estate',
                description: 'Estate transactions',
                inProgress: estateRefreshInProgress,
                onClick: this.refreshEstateGSheet
            },
            {
                id: 'tax',
                label: 'Tax',
                description: 'Tax records',
                inProgress: taxRefreshInProgress,
                onClick: this.refreshTaxGSheet
            },
            {
                id: 'timeline',
                label: 'Timeline',
                description: 'Life events',
                inProgress: timelineRefreshInProgress,
                onClick: this.refreshTimelineGSheet
            }
        ]

        return (
            <main className="refresh-page" id="cards">
                <Segment raised color="brown" className="refresh-panel">
                    <Label ribbon size="huge">Refresh Sheet</Label>
                    <Divider/>
                    <Segment inverted color="brown">
                        <div className="refresh-grid">
                            {refreshActions.map((action) => (
                                <button
                                    key={action.id}
                                    type="button"
                                    className={`refresh-action refresh-action--${action.id}`}
                                    onClick={action.onClick}
                                    disabled={action.inProgress}
                                    aria-busy={action.inProgress}
                                >
                                    <span className="refresh-action__icon" aria-hidden="true">
                                        <Icon name="refresh"/>
                                    </span>
                                    <span className="refresh-action__copy">
                                        <span className="refresh-action__label">{action.label}</span>
                                        <span className="refresh-action__description" aria-live="polite">
                                            {action.inProgress ? 'Refreshing…' : action.description}
                                        </span>
                                    </span>
                                    <Icon
                                        name={action.inProgress ? 'circle notched' : 'arrow right'}
                                        loading={action.inProgress}
                                        className="refresh-action__indicator"
                                        aria-hidden="true"
                                    />
                                </button>
                            ))}
                        </div>
                    </Segment>
                </Segment>
            </main>
        );
    }

}

export default RefreshGoogleSheets;