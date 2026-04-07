import { Skeleton } from "@rneui/themed";
import { FlatList, View } from 'react-native';

const SearchEventSkeleton = () => {

    return (
        <FlatList
            style={{ paddingTop: 5 }}
            data={[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]}
            scrollEnabled={false}
            renderItem={() => (
                <View
                    style={{
                        flexDirection: "row",
                        flex: 1,
                        flexGrow: 1,
                        alignItems: "center",
                        marginBottom: 9,
                    }}
                >
                    <View style={{ flex: 2 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center" }}>
                            <Skeleton
                                style={{ marginLeft: 10 }}
                                circle={true}
                                height={50}
                                width={50}
                            />
                            <View style={{ marginLeft: 10, flex: 2, gap: 4 }}>
                                <Skeleton
                                    height={14}
                                    width={100}
                                />
                                <Skeleton
                                    height={14}
                                    width={300}

                                />
                                <Skeleton
                                    height={14}
                                    width={300}

                                />

                            </View>
                        </View>
                    </View>
                </View>




            )}
        />
    );


};

export default SearchEventSkeleton;