import React, { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router'
import { getLeaderboards } from 'Utilities/redux/leaderboardReducer'
import LeaderboardList from 'Components/LeaderboardView/LeaderboardList'
import LastWeeksWinners from 'Components/LeaderboardView/LastWeeksWinners'
import './HomeView.scss'

// Home page card with last week's winners and the top three, linking to the leaderboard.
const LeaderboardSummary = () => {
  const dispatch = useDispatch()

  const { leaderboard } = useSelector(({ leaderboard }) => leaderboard.data)

  useEffect(() => {
    if (!leaderboard) dispatch(getLeaderboards())
  }, [])

  return (
    <Link to="/leaderboard" className="homeview-leaderboard-link">
      <div className="homeview-card">
        <LastWeeksWinners />
        <LeaderboardList amountToShow={3} />
      </div>
    </Link>
  )
}

export default LeaderboardSummary
