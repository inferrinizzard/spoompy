import type { BarDatum, BarTooltipProps } from "@nivo/bar";
import type { SliceTooltipProps } from "@nivo/line";

import { useAppSelector } from "@/redux/client";
import { selectTimeStep } from "@/redux/slices/analysisSlice";
import { selectPlaylists } from "@/redux/slices/playlistSlice";
import { formatDate } from "@/utils/dateFormat";

import type { SliceLineSeries } from "./LineChart";

interface ColourSquareProps {
	colour: string;
}

const ColourSquare: React.FC<ColourSquareProps> = ({ colour }) => (
	<div
		style={{
			height: "1rem",
			width: "1rem",
			aspectRatio: "1",
			backgroundColor: colour,
		}}
	/>
);

const tooltipStyle = {
	background: "white",
	padding: "9px 12px",
	border: "1px solid #ccc",
};

export const NivoSliceTooltip: React.FC<SliceTooltipProps<SliceLineSeries>> = ({
	slice,
}) => {
	const playlists = useAppSelector(selectPlaylists);
	const timeStep = useAppSelector(selectTimeStep);

	return (
		<div style={tooltipStyle}>
			<div>{formatDate(slice.points[0].data.x as Date, timeStep)}</div>
			<table>
				<tbody>
					{slice.points.map((point) => (
						<tr key={`slice-tooltip-${point.id}`}>
							<td>
								<ColourSquare colour={point.seriesColor} />
							</td>
							<td>{playlists[point.seriesId].name}</td>
							<td>
								<b>{point.data.y.toString()}</b>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
};

export const NivoBarTooltip = (props: BarTooltipProps<BarDatum>) => {
	const playlists = useAppSelector(selectPlaylists);

	return (
		<div style={{ ...tooltipStyle, display: "flex", gap: "0.5rem" }}>
			<div>
				<ColourSquare colour={props.color} />
			</div>
			<div>{playlists[props.indexValue].name}</div>
			<div>{"-"}</div>
			<div>
				<b>{props.value}</b>
			</div>
		</div>
	);
};
